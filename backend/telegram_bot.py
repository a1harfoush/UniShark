import asyncio
import logging
import os
from datetime import datetime, timedelta
from html import escape

import pytz
from dotenv import load_dotenv
from telegram import InlineKeyboardButton, InlineKeyboardMarkup, Update
from telegram.ext import Application, CommandHandler, ContextTypes, MessageHandler, filters

from celery_app import celery_app
from db.supabase_client import get_supabase_client
from notifications.personality import apply_html_personality, html_line, normalize_personality
from core.task_store import enqueue_scrape
from postgrest.exceptions import APIError
from utils.date_processor import get_tasks_by_deadline

load_dotenv()

logging.basicConfig(
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s", level=logging.WARNING
)
logger = logging.getLogger(__name__)
logger.setLevel(logging.INFO)
logging.getLogger("httpx").setLevel(logging.WARNING)

TELEGRAM_BOT_TOKEN = os.getenv("TELEGRAM_BOT_TOKEN")
CAIRO_TZ = pytz.timezone("Africa/Cairo")


def _db():
    return get_supabase_client()


def _get_user_by_chat_id(chat_id: int | str):
    db = _db()
    fields = "user_id, telegram_chat_id"
    try:
        response = db.table("user_credentials").select(fields + ", notification_personality").eq(
            "telegram_chat_id", str(chat_id)
        ).limit(1).execute()
    except APIError as exc:
        if exc.code not in {"PGRST204", "42703"} or "notification_personality" not in (exc.message or ""):
            raise
        response = db.table("user_credentials").select(fields).eq(
            "telegram_chat_id", str(chat_id)
        ).limit(1).execute()
    return response.data[0] if response.data else None


def _personality_for(chat_id: int | str) -> str:
    user = _get_user_by_chat_id(chat_id)
    return normalize_personality(user.get("notification_personality") if user else None)


def _get_latest_scrape(user_id: str):
    response = _db().table("scrape_history").select(
        "scraped_data, scraped_at"
    ).eq("user_id", user_id).eq("status", "success").order(
        "scraped_at", desc=True
    ).limit(1).execute()
    return response.data[0] if response.data else None


def _linked_context(chat_id: int | str):
    user = _get_user_by_chat_id(chat_id)
    if not user:
        return None, None, None
    return user, normalize_personality(user.get("notification_personality")), _get_latest_scrape(user["user_id"])


async def _reply(update: Update, message: str, personality: str = "default", keyboard=None):
    await update.message.reply_html(
        apply_html_personality(message, personality),
        reply_markup=keyboard,
        disable_web_page_preview=True,
    )


def _format_task(task: dict) -> str:
    name = escape(task.get("name", "Unnamed"))
    course = escape(task.get("course", "N/A"))
    due = escape(task.get("closed_at_display") or task.get("closed_at") or "N/A")
    status = escape(task.get("submit_status") or task.get("grade") or task.get("grading_status") or "")
    status_line = f"\n   {status}" if status else ""
    return f"• <b>{name}</b>\n   {course}\n   Due: {due}{status_line}"


def _tasks_for_today(scraped_data: dict, task_type: str | None = None):
    now = datetime.now(CAIRO_TZ)
    today_end = now.replace(hour=23, minute=59, second=59, microsecond=999999)
    tasks = []
    for task in get_tasks_by_deadline(scraped_data, days_ahead=1):
        deadline = task.get("deadline_datetime")
        if deadline and now <= deadline <= today_end:
            if task_type is None or task.get("task_type") == task_type:
                tasks.append(task)
    return tasks


def _format_findings(scraped_data: dict) -> str:
    assignments = scraped_data.get("assignments", {}).get("assignments", [])
    quizzes = (
        scraped_data.get("quizzes", {}).get("quizzes_without_results", [])
        + scraped_data.get("quizzes", {}).get("quizzes_with_results", [])
    )
    absences = scraped_data.get("absences", {}).get("absences", [])
    today_tasks = _tasks_for_today(scraped_data)

    lines = [
        "<b>Hunt findings</b>",
        html_line("Assignments", len(assignments)),
        html_line("Quizzes", len(quizzes)),
        html_line("Absence records", len(absences)),
        html_line("Due today", len(today_tasks)),
    ]

    if today_tasks:
        lines.append("\n<b>Today</b>")
        lines.extend(_format_task(task) for task in today_tasks[:8])
    return "\n".join(lines)


async def start(update: Update, context: ContextTypes.DEFAULT_TYPE) -> None:
    user = update.effective_user
    chat_id = update.effective_chat.id

    logger.info("Telegram bot start requested")

    message = (
        f"<b>Welcome to UniShark Bot, {escape(user.first_name or 'hunter')}!</b>\n\n"
        "Use this ID in UniShark settings to connect Telegram notifications:\n\n"
        f"<b>Your Telegram Chat ID:</b> <code>{chat_id}</code>\n\n"
        "<b>Commands</b>\n"
        "/absence - show latest absence records\n"
        "/assignments - assignments due today\n"
        "/quizzes - quizzes due today\n"
        "/upcoming - assignments and quizzes due today\n"
        "/hunt - start a manual hunt and send findings here\n\n"
        "Paste the Chat ID into Settings, enable Telegram, then come back here."
    )

    frontend = os.getenv("FRONTEND_URL", "").strip().rstrip("/") or "https://unishark.harfoush.dev"
    keyboard = [[InlineKeyboardButton("Open UniShark", url=f"{frontend}/settings")]]
    await update.message.reply_html(message, reply_markup=InlineKeyboardMarkup(keyboard), disable_web_page_preview=True)


def _is_private_owner_chat(update: Update) -> bool:
    chat = update.effective_chat
    user = update.effective_user
    return bool(
        chat is not None
        and user is not None
        and getattr(chat, "type", None) == "private"
        and str(chat.id) == str(user.id)
    )


async def absence(update: Update, context: ContextTypes.DEFAULT_TYPE) -> None:
    if not _is_private_owner_chat(update):
        await _reply(update, "Account commands are only available in a private chat with UniShark Bot.")
        return
    user, personality, latest = await asyncio.to_thread(_linked_context, update.effective_chat.id)
    if not user:
        await _reply(update, "This chat is not linked yet. Use /start, copy your Chat ID, and paste it in UniShark settings.")
        return
    if not latest:
        await _reply(update, "No successful hunt data yet. Run /hunt first.", personality)
        return

    absences = latest["scraped_data"].get("absences", {}).get("absences", [])
    if not absences:
        await _reply(update, "No absence records found in the latest hunt.", personality)
        return

    lines = [f"<b>Latest absence records</b>\nLast hunt: {escape(str(latest.get('scraped_at', 'N/A')))}"]
    for item in absences[:12]:
        lines.append(
            "• "
            + escape(item.get("course", "N/A"))
            + f"\n   {html_line('Type', item.get('type', 'N/A'))}"
            + f"\n   {html_line('Date', item.get('date', 'N/A'))}"
            + f"\n   {html_line('Status', item.get('status', 'N/A'))}"
        )
    if len(absences) > 12:
        lines.append(f"\nShowing 12 of {len(absences)} records.")
    await _reply(update, "\n\n".join(lines), personality)


async def _send_tasks(update: Update, task_type: str | None, title: str) -> None:
    if not _is_private_owner_chat(update):
        await _reply(update, "Account commands are only available in a private chat with UniShark Bot.")
        return
    user, personality, latest = await asyncio.to_thread(_linked_context, update.effective_chat.id)
    if not user:
        await _reply(update, "This chat is not linked yet. Use /start, copy your Chat ID, and paste it in UniShark settings.")
        return
    if not latest:
        await _reply(update, "No successful hunt data yet. Run /hunt first.", personality)
        return

    tasks = _tasks_for_today(latest["scraped_data"], task_type)
    if not tasks:
        await _reply(update, f"No {title.lower()} due today.", personality)
        return

    lines = [f"<b>{escape(title)} due today</b>"]
    lines.extend(_format_task(task) for task in tasks[:10])
    if len(tasks) > 10:
        lines.append(f"\nShowing 10 of {len(tasks)} items.")
    await _reply(update, "\n\n".join(lines), personality)


async def assignments(update: Update, context: ContextTypes.DEFAULT_TYPE) -> None:
    await _send_tasks(update, "Assignment", "Assignments")


async def quizzes(update: Update, context: ContextTypes.DEFAULT_TYPE) -> None:
    await _send_tasks(update, "Quiz", "Quizzes")


async def upcoming(update: Update, context: ContextTypes.DEFAULT_TYPE) -> None:
    await _send_tasks(update, None, "Assignments and quizzes")


async def hunt(update: Update, context: ContextTypes.DEFAULT_TYPE) -> None:
    if not _is_private_owner_chat(update):
        await _reply(update, "Account commands are only available in a private chat with UniShark Bot.")
        return
    chat_id = update.effective_chat.id
    user, personality, latest_before = await asyncio.to_thread(_linked_context, chat_id)
    if not user:
        await _reply(update, "This chat is not linked yet. Use /start, copy your Chat ID, and paste it in UniShark settings.")
        return

    try:
        task_id = await asyncio.to_thread(enqueue_scrape, user["user_id"])
        await _reply(update, f"Manual hunt started.\nTask ID: <code>{escape(task_id)}</code>\nI will report findings here when it finishes.", personality)

        deadline = asyncio.get_running_loop().time() + 360
        while asyncio.get_running_loop().time() < deadline:
            result = celery_app.AsyncResult(task_id)
            status = await asyncio.to_thread(lambda: result.status)
            if status == "SUCCESS":
                outcome = await asyncio.to_thread(lambda: result.result)
                # Re-verify chat binding before sending delayed account findings
                current_user = await asyncio.to_thread(_get_user_by_chat_id, chat_id)
                if not current_user or current_user.get("user_id") != user["user_id"]:
                    return
                if isinstance(outcome, dict) and outcome.get("status") == "SUSPENDED":
                    await _reply(update, "Scraping is suspended. Check your settings and reset suspension in the dashboard.", personality)
                    return
                if isinstance(outcome, dict) and outcome.get("status") == "FAILED":
                    await _reply(update, "Hunt failed. Check your scraping status in the dashboard.", personality)
                    return
                latest = await asyncio.to_thread(_get_latest_scrape, user["user_id"])
                if latest and latest != latest_before:
                    await _reply(update, _format_findings(latest["scraped_data"]), personality)
                else:
                    await _reply(update, "Hunt finished. Check the dashboard for your latest findings.", personality)
                return
            if status in {"FAILURE", "REVOKED"}:
                await _reply(update, "Hunt failed. Check your scraping status in the dashboard.", personality)
                return
            await asyncio.sleep(5)

        await _reply(update, "Hunt is still running. Check the dashboard for live progress.", personality)
    except Exception:
        logger.warning("Telegram hunt request failed")
        await _reply(update, "The hunt could not be completed. Check the dashboard for status.", personality)


async def handle_message(update: Update, context: ContextTypes.DEFAULT_TYPE) -> None:
    if not _is_private_owner_chat(update):
        return
    personality = await asyncio.to_thread(_personality_for, update.effective_chat.id)
    await _reply(update, "Use /upcoming, /assignments, /quizzes, /absence, or /hunt.", personality)


def main() -> None:
    if not TELEGRAM_BOT_TOKEN:
        logger.error("TELEGRAM_BOT_TOKEN is not set. The bot cannot start.")
        return

    application = (
        Application.builder()
        .token(TELEGRAM_BOT_TOKEN)
        .concurrent_updates(True)
        .get_updates_read_timeout(30)
        .get_updates_write_timeout(30)
        .get_updates_connect_timeout(30)
        .build()
    )

    application.add_handler(CommandHandler("start", start))
    application.add_handler(CommandHandler("absence", absence))
    application.add_handler(CommandHandler("assignments", assignments))
    application.add_handler(CommandHandler("quizzes", quizzes))
    application.add_handler(CommandHandler("upcoming", upcoming))
    application.add_handler(CommandHandler("hunt", hunt))
    application.add_handler(MessageHandler(filters.TEXT & ~filters.COMMAND, handle_message))

    logger.info("Bot is starting with resource optimizations...")
    application.run_polling(
        poll_interval=30.0,
        timeout=20,
        bootstrap_retries=2,
    )
    logger.info("Bot has stopped.")


if __name__ == "__main__":
    main()
