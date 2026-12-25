"""
Gradebook scraping utilities for the backend scraper pipeline.
"""

import logging
import time

from selenium.common.exceptions import StaleElementReferenceException, TimeoutException
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from scraper.course_panels import is_empty_template

logger = logging.getLogger(__name__)

GRADEBOOK_URL = "https://dulms.deltauniv.edu.eg/GradeBook/StudentGradeBook"


def scrape_gradebook(driver):
    """
    Scrape graded activities from the DULMS gradebook page.

    Returns a structure grouped by course so the rest of the app can
    surface richer grade information without changing the scrape schema.
    """
    logger.info("Starting gradebook scraping...")

    results = {
        "courses": [],
        "total_courses": 0,
        "total_activities": 0,
        "graded_activities": 0,
    }

    seen = set()
    try:
        course_sections = driver.find_elements(
            By.CSS_SELECTOR, "section.panel.panel-default.grp-item"
        )
        results["total_courses"] = len(course_sections)
        logger.info("Found %s gradebook courses", len(course_sections))

        for index, course_section in enumerate(course_sections, start=1):
            try:
                course_header = course_section.find_element(
                    By.CSS_SELECTOR, "header.panel-heading strong.grp-name"
                )
                course_name = course_header.text.strip()
                if not course_name and is_empty_template(course_section):
                    results["total_courses"] -= 1
                    continue
                logger.info(
                    "Processing gradebook course %s/%s: %s",
                    index,
                    len(course_sections),
                    course_name,
                )

                panel_collapse = course_section.find_element(
                    By.CSS_SELECTOR, ".panel-collapse"
                )
                is_expanded = "in" in (panel_collapse.get_attribute("class") or "")

                if not is_expanded:
                    toggle_link = course_section.find_element(
                        By.CSS_SELECTOR, "a.accordion-toggle"
                    )
                    driver.execute_script(
                        "arguments[0].scrollIntoView({block: 'center'});", toggle_link
                    )
                    time.sleep(0.3)
                    driver.execute_script("arguments[0].click();", toggle_link)

                    try:
                        WebDriverWait(driver, 5).until(
                            lambda _: "in" in (panel_collapse.get_attribute("class") or "")
                        )
                        time.sleep(0.5)
                    except TimeoutException:
                        logger.warning(
                            "Failed to expand gradebook panel for course: %s", course_name
                        )
                        continue

                no_grades_div = course_section.find_elements(By.CSS_SELECTOR, ".no-grades")
                if no_grades_div:
                    results["courses"].append(
                        {
                            "course_name": course_name,
                            "activities": [],
                            "message": "No grades available",
                        }
                    )
                    continue

                grade_rows = course_section.find_elements(
                    By.CSS_SELECTOR, "table.dataTable tbody tr"
                )
                if not grade_rows:
                    continue

                activities = []
                for row in grade_rows:
                    try:
                        cells = row.find_elements(By.TAG_NAME, "td")
                        if len(cells) < 9:
                            continue

                        activity = {
                            "type": cells[2].text.strip(),
                            "name": cells[3].text.strip(),
                            "max_grade": cells[4].text.strip(),
                            "student_grade": cells[5].text.strip(),
                            "percent": cells[6].text.strip(),
                            "status": cells[7].text.strip(),
                            "attempts": cells[8].text.strip(),
                        }

                        key = (course_name.casefold(), *(value.casefold() for value in activity.values()))
                        if key in seen:
                            continue
                        seen.add(key)

                        if activity["student_grade"] and activity["student_grade"] not in {
                            "--",
                            "",
                            "No Submission",
                        }:
                            activities.append(activity)
                            results["graded_activities"] += 1

                        results["total_activities"] += 1
                    except Exception as row_error:
                        logger.warning("Error extracting gradebook row: %s", row_error)

                results["courses"].append(
                    {
                        "course_name": course_name,
                        "activities": activities,
                        "total_activities": len(activities),
                    }
                )

            except StaleElementReferenceException:
                logger.warning("Gradebook course element became stale, skipping")
            except Exception as course_error:
                logger.error("Error processing gradebook course: %s", course_error)

    except Exception as exc:
        logger.error("Error during gradebook scraping: %s", exc, exc_info=True)

    return results
