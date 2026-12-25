from datetime import datetime, timedelta, timezone

import pytest
from bs4 import BeautifulSoup
from selenium.common.exceptions import NoSuchElementException

from scraper.gradebook_scraper import scrape_gradebook
from scraper import scraper_logic
from utils.date_processor import parse_deadline_date
from utils.gradebook import extract_additional_gradebook_grades, extract_gradebook_grades


class HtmlElement:
    def __init__(self, tag):
        self.tag = tag

    @property
    def text(self):
        return self.tag.get_text()

    def get_attribute(self, name):
        if name == "textContent":
            return self.tag.get_text()
        value = self.tag.get(name)
        return " ".join(value) if isinstance(value, list) else value

    def is_displayed(self):
        return not self.tag.has_attr("hidden")

    def find_elements(self, by, selector):
        return [HtmlElement(tag) for tag in self.tag.select(selector)]

    def find_element(self, by, selector):
        found = self.find_elements(by, selector)
        if not found:
            raise NoSuchElementException(selector)
        return found[0]


@pytest.fixture
def gradebook_page():
    def row(kind, name, score):
        return (f"<tr><td>1</td><td>2</td><td>{kind}</td><td>{name}</td><td>10</td>"
                f"<td>{score}</td><td>80%</td><td>Graded</td><td>1</td></tr>")

    rows = row("Quiz", "Quiz 1", "8") * 2 + row("Lab", "Lab 1", "8") + row("Lab", "Lab 2", "--")
    return HtmlElement(BeautifulSoup(
        '<section class="panel panel-default grp-item"><header class="panel-heading">'
        '<strong class="grp-name">Biology</strong></header><div class="panel-collapse in">'
        f'<table class="dataTable"><tbody>{rows}</tbody></table></div></section>', "html.parser",
    ))


def test_gradebook_html_parses_twice_with_no_duplicate_rows(gradebook_page):
    first, second = scrape_gradebook(gradebook_page), scrape_gradebook(gradebook_page)
    assert first == second
    assert first["total_activities"] == 3
    assert first["graded_activities"] == 2
    assert [row["name"] for row in first["courses"][0]["activities"]] == ["Quiz 1", "Lab 1"]


def test_gradebook_skips_empty_hidden_panel(gradebook_page):
    template = BeautifulSoup(
        '<section hidden class="panel panel-default grp-item"><header class="panel-heading">'
        '<strong class="grp-name"></strong></header></section>', "html.parser",
    )
    gradebook_page.tag.append(template.section)
    results = scrape_gradebook(gradebook_page)
    assert results["total_courses"] == 1
    assert [row["course_name"] for row in results["courses"]] == ["Biology"]


@pytest.mark.parametrize(("scrape", "failures"), [
    (scraper_logic.scrape_quizzes, "quiz_courses_failed_expansion"),
    (scraper_logic.scrape_assignments, "assignment_courses_failed_expansion"),
])
def test_only_hidden_empty_sections_are_ignored(scrape, failures, monkeypatch):
    page = HtmlElement(BeautifulSoup("""
        <section hidden class="course-item"><strong class="course-name"></strong></section>
        <section class="course-item"><strong class="course-name">Physics</strong></section>
        <section class="course-item"></section>
        <section hidden class="course-item"><article>Unnamed work</article></section>
    """, "html.parser"))
    attempts = []
    monkeypatch.setattr(scraper_logic, "expand_course_panel", lambda _, section: attempts.append(section.text))
    result = scrape(page)
    assert attempts == ["Physics", "", "Unnamed work"]
    assert result[failures] == result["courses_found_on_page"] == ["Physics", "Unknown Course", "Unknown Course"]


def test_gradebook_deduplicates_legacy_rows_and_quiz_results(gradebook_page):
    gradebook = scrape_gradebook(gradebook_page)
    gradebook["courses"][0]["activities"] *= 2
    combined = {"gradebook": gradebook, "quizzes": {
        "quizzes_with_results": [{"course": "biology", "name": " Quiz 1 ", "grade": "8/10"}],
    }}
    assert len(extract_gradebook_grades(combined)) == 2
    assert [item["name"] for item in extract_additional_gradebook_grades(combined)] == ["Lab 1"]


@pytest.mark.parametrize("value,expected_offset", [
    ("2025-07-11T22:45:00Z", 0),
    ("2025-07-11T22:45:00.123+01:00", 1),
    ("Jul 11, 2025 at 10:45 PM", 3),
    ("Jan 11, 2025 at 10:45 PM", 2),
    ("2025-10-30T23:30:00", 2),  # Ambiguous hour uses the later UTC instant.
])
def test_deadline_parsing_preserves_offsets_and_cairo_dst(value, expected_offset):
    assert parse_deadline_date(value).utcoffset() == timedelta(hours=expected_offset)


def test_nonexistent_cairo_deadline_and_relative_dates(monkeypatch):
    from utils import date_processor

    class FrozenDatetime(datetime):
        @classmethod
        def now(cls, tz=None):
            instant = datetime(2025, 4, 24, 21, 30, tzinfo=timezone.utc)
            return instant.astimezone(tz)

    monkeypatch.setattr(date_processor, "datetime", FrozenDatetime)
    assert parse_deadline_date("2025-04-25T00:30:00") is None
    deadline = parse_deadline_date("Will be closed after: 2 Hours")
    assert deadline.hour == 2
    assert deadline.utcoffset() == timedelta(hours=3)
    assert parse_deadline_date("Will be opened at: Jul 11, 2025") is None
    assert parse_deadline_date("Will be closed after: unknown") is None
