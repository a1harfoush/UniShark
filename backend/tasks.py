# /backend/tasks.py
from celery_app import celery_app
from scraper.enhanced_scraper import run_enhanced_scrape_for_user
from notifications.unified_notifier import UnifiedNotifier, send_unified_deadline_reminder
from db.supabase_client import get_supabase_client
from core.security import decrypt_password, decrypt_secret_or_plaintext
from core.task_store import (
    claim_execution, enqueue_scrape, record_task_owner, refresh_scrape, release_execution,
    release_scrape, reserve_scrape,
)
from celery.exceptions import Ignore, Retry, SoftTimeLimitExceeded
from cryptography.fernet import InvalidToken
from uuid import uuid4
from utils.date_processor import process_scraped_data_dates, parse_stored_deadline
from utils.error_tracker import ErrorTracker, ErrorType
from utils.gradebook import build_grade_item_key, extract_additional_gradebook_grades
from datetime import datetime, timedelta, timezone
from supabase import Client

import logging
import gc
from utils.logging_config import configure_cairo_logging
from utils.memory_monitor import log_memory_usage

def send_first_scan_notification(scraped_data: dict, user_id: str) -> int:
    """
    Send notification for first scan containing ALL found data.
    Returns the count of items found.
    """
    try:
        
        notifier = UnifiedNotifier(user_id)
        notifier.send_first_scrape_confirmation(scraped_data)
        
        # Count all items found
        total_items = 0
        if 'quizzes' in scraped_data:
            total_items += len(scraped_data['quizzes'].get('quizzes_with_results', []))
            total_items += len(scraped_data['quizzes'].get('quizzes_without_results', []))
        if 'assignments' in scraped_data:
            total_items += len(scraped_data['assignments'].get('assignments', []))
        if 'absences' in scraped_data:
            total_items += len(scraped_data['absences'].get('absences', []))
        total_items += len(extract_additional_gradebook_grades(scraped_data))
        
        logging.info("First scrape notification sent. Total items: %d", total_items)
        return total_items
        
    except Exception as e:
        logging.error("First scrape notification failed")
        return 0

def compare_and_notify(last_data: dict, new_data: dict, user_id: str) -> int:
    """
    Compare previous scrape data with new data and send notifications only for new items.
    Returns the count of new items found.
    """
    try:
        new_items_count = 0
        new_items = {
            'quizzes_with_results': [],
            'quizzes_without_results': [],
            'assignments': [],
            'absences': [],
            'grades': []
        }
        
        # Compare quizzes with results
        if 'quizzes' in new_data and 'quizzes' in last_data:
            old_quizzes_with_results = last_data['quizzes'].get('quizzes_with_results', [])
            new_quizzes_with_results = new_data['quizzes'].get('quizzes_with_results', [])
            
            # A corrected score on an existing quiz is also a grade change.
            old_quiz_ids = {build_grade_item_key(q, include_value=True) for q in old_quizzes_with_results}
            
            for quiz in new_quizzes_with_results:
                quiz_id = build_grade_item_key(quiz, include_value=True)
                if quiz_id not in old_quiz_ids:
                    new_items['quizzes_with_results'].append(quiz)
                    new_items_count += 1
        
        # Compare quizzes without results
        if 'quizzes' in new_data and 'quizzes' in last_data:
            old_quizzes_without_results = last_data['quizzes'].get('quizzes_without_results', [])
            new_quizzes_without_results = new_data['quizzes'].get('quizzes_without_results', [])
            
            old_quiz_ids = {f"{q.get('course', '')}-{q.get('name', '')}" for q in old_quizzes_without_results}
            
            for quiz in new_quizzes_without_results:
                quiz_id = f"{quiz.get('course', '')}-{quiz.get('name', '')}"
                if quiz_id not in old_quiz_ids:
                    new_items['quizzes_without_results'].append(quiz)
                    new_items_count += 1
        
        # Compare assignments
        if 'assignments' in new_data and 'assignments' in last_data:
            old_assignments = last_data['assignments'].get('assignments', [])
            new_assignments = new_data['assignments'].get('assignments', [])
            
            old_assignment_ids = {f"{a.get('course', '')}-{a.get('name', '')}" for a in old_assignments}
            
            for assignment in new_assignments:
                assignment_id = f"{assignment.get('course', '')}-{assignment.get('name', '')}"
                if assignment_id not in old_assignment_ids:
                    new_items['assignments'].append(assignment)
                    new_items_count += 1
        
        # Compare absences
        if 'absences' in new_data and 'absences' in last_data:
            old_absences = last_data['absences'].get('absences', [])
            new_absences = new_data['absences'].get('absences', [])
            
            old_absence_ids = {f"{a.get('course', '')}-{a.get('date', '')}-{a.get('type', '')}" for a in old_absences}
            
            for absence in new_absences:
                absence_id = f"{absence.get('course', '')}-{absence.get('date', '')}-{absence.get('type', '')}"
                if absence_id not in old_absence_ids:
                    new_items['absences'].append(absence)
                    new_items_count += 1

        # Compare additional gradebook grades without duplicating quiz grade alerts
        old_grade_items = extract_additional_gradebook_grades(last_data)
        new_grade_items = extract_additional_gradebook_grades(new_data)
        old_grade_ids = {
            build_grade_item_key(item, include_value=True) for item in old_grade_items
        }

        for grade_item in new_grade_items:
            grade_id = build_grade_item_key(grade_item, include_value=True)
            if grade_id not in old_grade_ids:
                new_items['grades'].append(grade_item)
                new_items_count += 1
        
        # Send notifications only if there are new items
        if new_items_count > 0:
            notifier = UnifiedNotifier(user_id)
            notifier.send_new_items_notification(new_items)
            logging.info("New items notification sent. New items: %d", new_items_count)
        else:
            logging.info("No new scrape items found")
        
        return new_items_count
        
    except Exception as e:
        logging.error("Could not compare scrape results or send notifications")
        return 0

# Configure Cairo timezone for logging
configure_cairo_logging()

class PermanentScrapeError(Exception):
    pass


class TransientScrapeError(Exception):
    pass


_TRANSIENT_ERRORS = {
    ErrorType.WRONG_CAPTCHA, ErrorType.CAPTCHA_SERVICE_ERROR, ErrorType.NETWORK_TIMEOUT,
    ErrorType.CONNECTION_FAILED, ErrorType.PAGE_LOAD_FAILED, ErrorType.BROWSER_CRASHED,
    ErrorType.DRIVER_ERROR, ErrorType.SESSION_EXPIRED, ErrorType.DULMS_MAINTENANCE,
    ErrorType.DULMS_OVERLOADED,
}


@celery_app.task(bind=True, max_retries=2, default_retry_delay=60)
def execute_scrape_task(self, user_id: str, queue_type: str = "manual"):
    task_id = self.request.id or str(uuid4())
    execution_id = str(uuid4())
    if not claim_execution(user_id, execution_id):
        # Ignore a concurrent delivery without overwriting the active task's state.
        raise Ignore()

    owns_reservation = False
    keep_reservation = False
    credentials_found = False
    error_type = ErrorType.SCRAPING_FAILED

    def update_state(status: str, percentage: int):
        self.update_state(state="PROGRESS", meta={"status": status, "percentage": percentage})

    try:
        active_id = reserve_scrape(user_id, task_id)
        if active_id != task_id or not refresh_scrape(user_id, task_id):
            return {"status": "ACTIVE", "task_id": active_id}
        owns_reservation = True
        record_task_owner(task_id, user_id)
        log_memory_usage("task start")

        db = get_supabase_client()
        update_state("Fetching agent credentials", 10)
        rows = db.table("user_credentials").select("*").eq("user_id", user_id).limit(1).execute().data
        if not rows:
            raise PermanentScrapeError("DULMS credentials are missing.")
        credentials_found = True
        creds = rows[0]
        if creds.get("scraping_suspended"):
            return {"status": "SUSPENDED", "message": "Scraping suspended due to consecutive failures."}
        # A queued job or retry can outlive the user's opt-in.
        if queue_type != "manual" and not creds.get("is_automation_active"):
            return {"status": "DISABLED", "message": "Automatic scraping is off."}

        try:
            password = decrypt_password(creds.get("dulms_password_encrypted"))
        except (InvalidToken, UnicodeError, ValueError, TypeError):
            password = None
        if not creds.get("dulms_username") or not password:
            error_type = ErrorType.WRONG_CREDENTIALS
            raise PermanentScrapeError("Save valid DULMS credentials.")

        try:
            fcb_key = decrypt_secret_or_plaintext(creds.get("fcb_api_key"))
            nopecha_key = decrypt_secret_or_plaintext(creds.get("nopecha_api_key"))
        except (InvalidToken, UnicodeError, ValueError, TypeError):
            error_type = ErrorType.CAPTCHA_ERROR
            raise PermanentScrapeError("Save valid CAPTCHA API keys.") from None

        update_state("Launching stealth browser", 20)
        scrape = run_enhanced_scrape_for_user(
            user_id=user_id, username=creds["dulms_username"], password=password,
            fcb_api_key=fcb_key, nopecha_api_key=nopecha_key, progress_callback=update_state,
        )
        if scrape["status"] == "suspended":
            return {"status": "SUSPENDED", "message": "Scraping suspended due to consecutive failures."}
        if scrape["status"] != "success":
            error_type = ErrorType(scrape.get("error_type", ErrorType.SCRAPING_FAILED.value))
            if error_type in _TRANSIENT_ERRORS:
                raise TransientScrapeError("Temporary scraping failure.")
            raise PermanentScrapeError("Scrape failed. Check the scraping status for details.")

        update_state("Processing date formats", 94)
        data = process_scraped_data_dates(scrape["data"])
        previous = db.table("scrape_history").select("scraped_data").eq("user_id", user_id).eq(
            "status", "success"
        ).order("scraped_at", desc=True).limit(1).execute().data
        update_state("Processing notifications", 96)
        new_items = (
            compare_and_notify(previous[0].get("scraped_data") or {}, data, user_id)
            if previous else send_first_scan_notification(data, user_id)
        )
        db.table("scrape_history").insert({
            "user_id": user_id, "status": "success", "new_items_found": new_items,
            "log_message": f"Scrape successful. Found {new_items} new items.", "scraped_data": data,
        }).execute()
        ErrorTracker(user_id).log_success()
        return {"status": "SUCCESS", "new_items": new_items}

    except (TransientScrapeError, SoftTimeLimitExceeded) as exc:
        if isinstance(exc, SoftTimeLimitExceeded):
            error_type = ErrorType.NETWORK_TIMEOUT
        if self.request.retries < self.max_retries and refresh_scrape(user_id, task_id):
            try:
                self.retry(exc=TransientScrapeError("Temporary scraping failure."))
            except Retry:
                keep_reservation = True
                raise
        _record_scrape_failure(user_id, error_type)
        raise TransientScrapeError("Scrape failed after retries.") from None
    except Exception:
        if credentials_found:
            _record_scrape_failure(user_id, error_type)
        raise PermanentScrapeError("Scrape failed. Check the scraping status for details.") from None
    finally:
        if owns_reservation and not keep_reservation:
            release_scrape(user_id, task_id)
        release_execution(user_id, execution_id)
        gc.collect()


def _record_scrape_failure(user_id: str, error_type: ErrorType):
    try:
        from scraper.enhanced_scraper import friendly_error_message

        message = friendly_error_message(error_type)
        suspended = ErrorTracker(user_id).log_error(error_type, message)
        notifier = UnifiedNotifier(user_id)
        notifier.send_error_notification(error_type, message)
        if suspended:
            notifier.send_suspension_notification()
    except Exception:
        logging.error("Could not record or notify about scrape failure")


def active_automation_users(db: Client) -> list[dict]:
    rows = db.table("user_credentials").select(
        "user_id, check_interval_hours, scraping_suspended"
    ).eq("is_automation_active", True).execute().data
    return [row for row in rows or [] if not row.get("scraping_suspended")]


@celery_app.task
def queue_all_users_scrape():
    """
    This master task runs frequently (e.g., every hour).
    It checks which users are due for a scrape based on their
    personal 'check_interval_hours' setting.
    """
    logging.info("Master scheduler running: Checking for users due for a scrape.")
    db: Client = get_supabase_client()

    # 1. Get all users who have automation enabled
    active_users = active_automation_users(db)
    if not active_users:
        logging.info("No users with active automation. Scheduler finished.")
        return

    now = datetime.now(timezone.utc)
    for prefs in active_users:
        user_id = prefs["user_id"]
        cutoff = (now - timedelta(hours=prefs.get("check_interval_hours") or 4)).isoformat()
        if db.table("scrape_history").select("id").eq("user_id", user_id).gte(
            "scraped_at", cutoff
        ).limit(1).execute().data:
            continue
        try:
            recent_failures = db.table("scraping_errors").select("id").eq("user_id", user_id).neq(
                "error_type", "success"
            ).neq("error_type", "manual_reset").gte("occurred_at", cutoff).limit(1).execute().data
        except Exception:
            logging.warning("Could not check recent failures for a scheduled scrape")
            continue
        if not recent_failures:
            enqueue_scrape(user_id, "background")


@celery_app.task
def check_for_deadline_reminders():
    logging.info("Starting hourly check for deadline reminders...")
    db = get_supabase_client()
    now = datetime.now(timezone.utc)

    # 1. Get users with deadline notifications enabled directly from user_credentials
    try:
        users_response = db.table('user_credentials').select(
            'user_id, deadline_reminder_hours'
        ).eq('deadline_notifications', True).gt('deadline_reminder_hours', 0).execute()
        
        if not users_response.data:
            logging.info("No users with deadline notifications enabled or reminder hours set.")
            return "No users with deadline notifications enabled."
            
    except Exception as e:
        logging.error(f"Error fetching user credentials for deadline reminders: {e}")
        return "Error fetching user credentials."

    for user_prefs in users_response.data:
        user_id = user_prefs['user_id']
        reminder_hours = user_prefs['deadline_reminder_hours']

        try:
            # 2. Get the user's most recent successful scrape data
            scrape_resp = db.table('scrape_history').select('scraped_data, scraped_at').eq(
                'user_id', user_id
            ).eq('status', 'success').order('scraped_at', desc=True).limit(1).execute()
            if not scrape_resp.data or not scrape_resp.data[0].get('scraped_data'):
                logging.info("No successful scrape data available for deadline reminders")
                continue

            scraped_data = scrape_resp.data[0]['scraped_data']
            all_tasks = (scraped_data.get('quizzes', {}).get('quizzes_without_results', []) +
                         scraped_data.get('assignments', {}).get('assignments', []))

            for task in all_tasks:
                deadline = parse_stored_deadline(task, scrape_resp.data[0].get('scraped_at'))
                if not deadline:
                    continue

                reminder_window_start = deadline - timedelta(hours=reminder_hours)

                # Check if the current time is within the reminder window
                if reminder_window_start <= now < deadline:
                    # Use a stable, unique identifier for the task, matching the DB schema
                    task_identifier = str(task.get('id', f"{task.get('course', 'N/A')}-{task.get('name', 'N/A')}"))

                    try:
                        claimed = db.table("sent_reminders").upsert({
                            "user_id": user_id,
                            "task_identifier": task_identifier,
                            "sent_at": now.isoformat(),
                        }, on_conflict="user_id,task_identifier", ignore_duplicates=True).execute()
                    except Exception:
                        logging.error("Failed to claim a deadline reminder")
                        continue
                    if not claimed.data:
                        continue

                    # 7. THEN: Send unified deadline reminder notification
                    try:
                        send_unified_deadline_reminder(user_id, task, deadline, reminder_hours)
                        logging.info("Deadline reminder sent")
                    except Exception as e:
                        logging.error("Failed to send deadline reminder")
                        # Note: We don't remove the sent_reminders record here to avoid spam retries
        
        except Exception as e:
            logging.error("Deadline reminder processing failed")
            continue # Move to the next user

    return "Deadline reminder check completed."
