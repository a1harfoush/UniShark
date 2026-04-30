"""
DULMS Grade Book Scraper
Efficiently scrapes student grades from the DULMS grade book page.
"""

import logging
from selenium.webdriver.common.by import By
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.support.ui import WebDriverWait
from selenium.common.exceptions import TimeoutException, StaleElementReferenceException
import time

# Setup logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(levelname)s - %(message)s"
)
logger = logging.getLogger(__name__)

GRADEBOOK_URL = "https://dulms.deltauniv.edu.eg/GradeBook/StudentGradeBook"


def scrape_gradebook(driver):
    """
    Scrapes grade book data by expanding each course and extracting grades.
    Only extracts rows that have actual student grades.
    
    Returns:
        dict: Structured grade data by course
    """
    logger.info("Starting grade book data extraction...")
    
    results = {
        "courses": [],
        "total_courses": 0,
        "total_activities": 0,
        "graded_activities": 0
    }
    
    try:
        # Find all course sections
        course_sections = driver.find_elements(By.CSS_SELECTOR, "section.panel.panel-default.grp-item")
        results["total_courses"] = len(course_sections)
        logger.info(f"Found {len(course_sections)} courses on grade book page")
        
        for idx, course_section in enumerate(course_sections, 1):
            try:
                # Extract course name from header
                course_header = course_section.find_element(By.CSS_SELECTOR, "header.panel-heading strong.grp-name")
                course_name = course_header.text.strip()
                logger.info(f"Processing course {idx}/{len(course_sections)}: {course_name}")
                
                # Check if panel is collapsed
                panel_collapse = course_section.find_element(By.CSS_SELECTOR, ".panel-collapse")
                is_expanded = "in" in panel_collapse.get_attribute("class")
                
                # Expand if collapsed
                if not is_expanded:
                    toggle_link = course_section.find_element(By.CSS_SELECTOR, "a.accordion-toggle")
                    driver.execute_script("arguments[0].scrollIntoView({block: 'center'});", toggle_link)
                    time.sleep(0.3)
                    driver.execute_script("arguments[0].click();", toggle_link)
                    
                    # Wait for expansion
                    try:
                        WebDriverWait(driver, 5).until(
                            lambda d: "in" in panel_collapse.get_attribute("class")
                        )
                        time.sleep(0.5)
                        logger.info(f"  ✓ Expanded course panel")
                    except TimeoutException:
                        logger.warning(f"  ✗ Failed to expand course: {course_name}")
                        continue
                
                # Check if there's a "no grades" message
                no_grades_div = course_section.find_elements(By.CSS_SELECTOR, ".no-grades")
                if no_grades_div:
                    logger.info(f"  → No grades available for this course")
                    results["courses"].append({
                        "course_name": course_name,
                        "activities": [],
                        "message": "No grades available"
                    })
                    continue
                
                # Extract grade table
                grade_table = course_section.find_elements(By.CSS_SELECTOR, "table.dataTable tbody tr")
                
                if not grade_table:
                    logger.info(f"  → No grade table found")
                    continue
                
                activities = []
                for row in grade_table:
                    try:
                        cells = row.find_elements(By.TAG_NAME, "td")
                        if len(cells) < 9:
                            continue
                        
                        # Extract data from cells
                        activity_type = cells[2].text.strip()
                        activity_name = cells[3].text.strip()
                        activity_grade = cells[4].text.strip()
                        student_grade = cells[5].text.strip()
                        student_percent = cells[6].text.strip()
                        student_status = cells[7].text.strip()
                        attempts = cells[8].text.strip()
                        
                        # Only include if student has a grade (not empty, not "--")
                        if student_grade and student_grade not in ["--", "", "No Submission"]:
                            activities.append({
                                "type": activity_type,
                                "name": activity_name,
                                "max_grade": activity_grade,
                                "student_grade": student_grade,
                                "percent": student_percent,
                                "status": student_status,
                                "attempts": attempts
                            })
                            results["graded_activities"] += 1
                        
                        results["total_activities"] += 1
                        
                    except Exception as row_error:
                        logger.warning(f"  Error extracting row data: {row_error}")
                        continue
                
                logger.info(f"  ✓ Extracted {len(activities)} graded activities")
                
                results["courses"].append({
                    "course_name": course_name,
                    "activities": activities,
                    "total_activities": len(activities)
                })
                
            except StaleElementReferenceException:
                logger.warning(f"Stale element for course {idx}, skipping")
                continue
            except Exception as course_error:
                logger.error(f"Error processing course {idx}: {course_error}")
                continue
        
        logger.info(f"Grade book extraction completed:")
        logger.info(f"  - Courses processed: {results['total_courses']}")
        logger.info(f"  - Total activities: {results['total_activities']}")
        logger.info(f"  - Graded activities: {results['graded_activities']}")
        
    except Exception as exc:
        logger.error(f"Error during grade book extraction: {exc}", exc_info=True)
    
    return results


def navigate_to_gradebook(driver):
    """Navigate to the grade book page and wait for content to load."""
    logger.info(f"Navigating to grade book: {GRADEBOOK_URL}")
    
    try:
        driver.get(GRADEBOOK_URL)
        
        # Wait for course sections to load
        WebDriverWait(driver, 30).until(
            EC.presence_of_element_located((By.CSS_SELECTOR, "section.panel-default.grp-item"))
        )
        
        time.sleep(2)  # Allow dynamic content to settle
        logger.info("Grade book page loaded successfully")
        return True
        
    except TimeoutException:
        logger.error("Timeout waiting for grade book page to load")
        return False
    except Exception as exc:
        logger.error(f"Error navigating to grade book: {exc}")
        return False


# Integration function for use with existing scrapers
def add_gradebook_to_scraper(driver, scraped_data):
    """
    Add grade book scraping to existing scraper workflow.
    
    Args:
        driver: Selenium WebDriver instance (already logged in)
        scraped_data: Existing scraped data dictionary
    
    Returns:
        Updated scraped_data with grade book information
    """
    if navigate_to_gradebook(driver):
        scraped_data["gradebook"] = scrape_gradebook(driver)
    else:
        scraped_data["gradebook"] = {"error": "Failed to load grade book page"}
    
    return scraped_data
