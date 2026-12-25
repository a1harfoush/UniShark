# /backend/scraper/enhanced_scraper.py
"""
Enhanced scraper with comprehensive error tracking and user notifications
"""

import logging
from typing import Dict
from scraper.scraper_logic import (
    initialize_driver, login, navigate_to_page, scrape_quizzes, 
    scrape_assignments, scrape_absence_data, scrape_course_registration_data,
    QUIZZES_URL, ASSIGNMENTS_URL, ABSENCE_URL, COURSE_REG_URL,
    CaptchaApiKeysRequiredError, WrongCredentialsError
)
from scraper.gradebook_scraper import GRADEBOOK_URL, scrape_gradebook
from celery.exceptions import SoftTimeLimitExceeded
from selenium.webdriver.common.by import By
from utils.error_tracker import ErrorTracker, ErrorType, detect_error_type

logger = logging.getLogger(__name__)

class EnhancedScraper:
    """Enhanced scraper with error tracking and user notifications"""
    
    def __init__(self, user_id: str):
        self.error_tracker = ErrorTracker(user_id)
    
    def run_scrape_with_error_tracking(self, username: str, password: str, 
                                     fcb_api_key: str, nopecha_api_key: str,
                                     progress_callback=None) -> Dict:
        """
        Enhanced scraper with comprehensive error tracking and notifications
        """
        logger.info("Starting enhanced scrape")
        
        # Store progress callback for use in methods
        self.progress_callback = progress_callback
        
        def update_progress(status: str, percentage: int):
            """Helper to safely call progress callback"""
            if self.progress_callback:
                try:
                    self.progress_callback(status, percentage)
                except Exception as e:
                    logger.warning("Progress callback failed")
        
        # Check if scraping is suspended
        if self.error_tracker.is_scraping_suspended():
            logger.warning("Scraping is suspended")
            return {
                "status": "suspended", 
                "error": "Scraping suspended due to consecutive failures",
            }
        
        driver = None
        scraped_data = {
            "quizzes": {},
            "assignments": {},
            "absences": {},
            "course_registration": {},
            "gradebook": {},
        }
        
        try:
            # Initialize driver with enhanced error detection
            update_progress("Initializing stealth browser", 22)
            driver = self._initialize_driver_with_tracking()
            update_progress("Browser ready, connecting to target", 25)
            
            # Perform login with enhanced error detection
            update_progress("Navigating to login portal", 28)
            login(driver, username, password, fcb_api_key, nopecha_api_key)
            update_progress("Login successful, session established", 40)
            
            # Scrape all pages with progress updates
            self._scrape_all_pages_with_tracking(driver, scraped_data, update_progress)
            
            return {"status": "success", "data": scraped_data}
        except SoftTimeLimitExceeded:
            raise
        except CaptchaApiKeysRequiredError:
            return {"status": "failed", "error_type": ErrorType.CAPTCHA_ERROR.value}
        except WrongCredentialsError:
            return {"status": "failed", "error_type": ErrorType.WRONG_CREDENTIALS.value}
        except Exception as error:
            page_source = ""
            if driver:
                try:
                    page_source = driver.page_source
                except Exception:
                    pass
            error_type = detect_error_type(str(error), page_source)
            logger.warning("Scrape failed: %s", error_type.value)
            return {"status": "failed", "error_type": error_type.value}
        finally:
            self._cleanup_driver(driver)

    def _initialize_driver_with_tracking(self):
        try:
            return initialize_driver(headless=True)
        except SoftTimeLimitExceeded:
            raise
        except Exception as exc:
            raise RuntimeError("Browser driver failed") from exc

    def _scrape_all_pages_with_tracking(self, driver, scraped_data: Dict, update_progress=None):
        """Scrape all pages with individual error tracking and progress updates"""
        # Define pages with progress percentages for real-time updates
        page_map = {
            "quizzes": {
                "url": QUIZZES_URL,
                "wait_selector": (By.CSS_SELECTOR, "section.course-item"),
                "scrape_func": scrape_quizzes,
                "start_progress": 42,
                "end_progress": 52,
                "status_navigating": "Navigating to quizzes page",
                "status_scraping": "Extracting quiz data",
                "status_complete": "Quiz data captured"
            },
            "assignments": {
                "url": ASSIGNMENTS_URL,
                "wait_selector": (By.CSS_SELECTOR, "section.course-item"),
                "scrape_func": scrape_assignments,
                "start_progress": 53,
                "end_progress": 62,
                "status_navigating": "Navigating to assignments page",
                "status_scraping": "Extracting assignment data",
                "status_complete": "Assignment data captured"
            },
            "absences": {
                "url": ABSENCE_URL,
                "wait_selector": (By.CSS_SELECTOR, "div.panel-group.course-grp"),
                "scrape_func": scrape_absence_data,
                "start_progress": 63,
                "end_progress": 72,
                "status_navigating": "Navigating to absence records",
                "status_scraping": "Extracting absence data",
                "status_complete": "Absence data captured"
            },
            "course_registration": {
                "url": COURSE_REG_URL,
                "wait_selector": (By.ID, "courses-items"),
                "scrape_func": scrape_course_registration_data,
                "start_progress": 73,
                "end_progress": 80,
                "status_navigating": "Navigating to course registration",
                "status_scraping": "Extracting registration data",
                "status_complete": "Registration data captured"
            },
            "gradebook": {
                "url": GRADEBOOK_URL,
                "wait_selector": (By.CSS_SELECTOR, "section.panel-default.grp-item"),
                "scrape_func": scrape_gradebook,
                "start_progress": 81,
                "end_progress": 88,
                "status_navigating": "Navigating to gradebook",
                "status_scraping": "Extracting gradebook data",
                "status_complete": "Gradebook data captured"
            }
        }
        
        for key, config in page_map.items():
            try:
                # Validate session before each page
                try:
                    driver.current_url  # Simple session check
                except Exception as session_error:
                    logger.warning("Browser session is unavailable")
                    raise RuntimeError("Session expired") from session_error

                # Update progress: navigating
                if update_progress:
                    update_progress(config["status_navigating"], config["start_progress"])
                
                logger.info(f"Starting {key} scraping...")
                
                if navigate_to_page(driver, config["url"], config["wait_selector"]):
                    # Update progress: scraping
                    if update_progress:
                        mid_progress = (config["start_progress"] + config["end_progress"]) // 2
                        update_progress(config["status_scraping"], mid_progress)
                    
                    scraped_data[key] = config["scrape_func"](driver)
                    
                    # Update progress: complete
                    if update_progress:
                        update_progress(config["status_complete"], config["end_progress"])
                    
                    logger.info(f"Successfully scraped {key}")
                else:
                    error_msg = f"Failed to navigate to {key} page"
                    logger.warning(error_msg)
                    scraped_data[key] = {"error": error_msg}
                    
            except SoftTimeLimitExceeded:
                raise
            except Exception as exc:
                if "session" in str(exc).lower():
                    raise RuntimeError("Session expired") from exc
                logger.warning("Failed to scrape the %s page", key)
                scraped_data[key] = {"error": f"Failed to scrape {key}"}

        if all(not page or "error" in page for page in scraped_data.values()):
            raise RuntimeError("All DULMS pages failed to load")

    def _cleanup_driver(self, driver):
        """Enhanced driver cleanup"""
        if driver:
            try:
                # Close all windows
                for handle in driver.window_handles:
                    driver.switch_to.window(handle)
                    driver.close()
            except Exception as cleanup_error:
                logger.warning(f"Error during window cleanup: {cleanup_error}")
            
            try:
                driver.quit()
                logger.info("Driver successfully quit")
            except Exception as quit_error:
                logger.warning(f"Error during driver quit: {quit_error}")

def run_enhanced_scrape_for_user(user_id: str, username: str, password: str, 
                                fcb_api_key: str, nopecha_api_key: str,
                                progress_callback=None) -> Dict:
    """
    Main function to run enhanced scraping with error tracking
    """
    scraper = EnhancedScraper(user_id)
    return scraper.run_scrape_with_error_tracking(username, password, fcb_api_key, nopecha_api_key, progress_callback)


def friendly_error_message(error_type: ErrorType) -> str:
    """Convert technical error to user-friendly message"""
    friendly_messages = {
        ErrorType.WRONG_CREDENTIALS: "Your DULMS username or password appears to be incorrect. Please check your credentials in settings.",
        ErrorType.WRONG_CAPTCHA: "CAPTCHA verification failed. This might be due to CAPTCHA service issues or poor image quality.",
        ErrorType.CAPTCHA_ERROR: "CAPTCHA is required but no valid API keys were provided. Please add your CAPTCHA solving API keys in settings.",
        ErrorType.IP_BANNED: "Your IP address appears to be temporarily banned. Please try again later or contact support.",
        ErrorType.NO_CAPTCHA_CREDIT: "Your CAPTCHA service has run out of credits. Please top up your account or check your API keys.",
        ErrorType.CAPTCHA_SERVICE_ERROR: "CAPTCHA solving service is experiencing issues. Please check your API keys or try again later.",
        ErrorType.NETWORK_TIMEOUT: "Network connection timed out. Please check your internet connection.",
        ErrorType.CONNECTION_FAILED: "Failed to connect to DULMS. The server might be down or experiencing issues.",
        ErrorType.PAGE_LOAD_FAILED: "Failed to load DULMS page. The website might be experiencing issues.",
        ErrorType.BROWSER_CRASHED: "Browser crashed during scraping. This is usually a temporary issue.",
        ErrorType.DRIVER_ERROR: "Browser driver encountered an error. Please try again later.",
        ErrorType.SESSION_EXPIRED: "Login session expired during scraping. Will retry on next scheduled run.",
        ErrorType.DULMS_MAINTENANCE: "DULMS is currently under maintenance. Scraping will resume automatically when available.",
        ErrorType.DULMS_OVERLOADED: "DULMS server is overloaded. Will retry later when traffic is lower.",
        ErrorType.UNEXPECTED_PAGE_STRUCTURE: "DULMS page structure has changed. Our team has been notified for updates.",
        ErrorType.UNKNOWN_ERROR: "An unexpected error occurred. Our team has been notified."
    }

    return friendly_messages.get(error_type, "Scraping could not be completed. Please try again later.")
