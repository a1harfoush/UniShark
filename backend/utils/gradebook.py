from typing import Any, Dict, List


def extract_gradebook_grades(scraped_data: Dict[str, Any]) -> List[Dict[str, str]]:
    """Flatten gradebook activities into a grade list used across the app."""
    gradebook = scraped_data.get("gradebook", {}) if isinstance(scraped_data, dict) else {}
    courses = gradebook.get("courses", []) if isinstance(gradebook, dict) else []

    grade_items: List[Dict[str, str]] = []

    seen = set()
    for course in courses or []:
        if not isinstance(course, dict):
            continue

        course_name = str(course.get("course_name", "")).strip()
        activities = course.get("activities", [])
        if not isinstance(activities, list):
            continue

        for activity in activities:
            if not isinstance(activity, dict):
                continue

            student_grade = str(activity.get("student_grade", "")).strip()
            if not student_grade or student_grade in {"--", "No Submission"}:
                continue

            max_grade = str(activity.get("max_grade", "")).strip()
            display_grade = (
                f"{student_grade}/{max_grade}" if max_grade else student_grade
            )

            grade_item = {
                "course": course_name,
                "name": str(activity.get("name", "")).strip(),
                "type": str(activity.get("type", "")).strip() or "Gradebook",
                "grade": display_grade,
                "student_grade": student_grade,
                "max_grade": max_grade,
                "percent": str(activity.get("percent", "")).strip(),
                "status": str(activity.get("status", "")).strip(),
                "attempts": str(activity.get("attempts", "")).strip(),
            }
            key = build_grade_item_key(grade_item, include_value=True)
            if key not in seen:
                seen.add(key)
                grade_items.append(grade_item)

    return grade_items


def extract_additional_gradebook_grades(scraped_data: Dict[str, Any]) -> List[Dict[str, str]]:
    """
    Return gradebook items that are not already represented by quiz results.

    This avoids double-counting and double-notifying quiz grades that appear in
    both the quizzes page and the gradebook.
    """
    all_gradebook_items = extract_gradebook_grades(scraped_data)

    quiz_keys = {
        (
            str(quiz.get("course", "")).strip().lower(),
            "quiz",
            str(quiz.get("name", "")).strip().lower(),
        )
        for quiz in (scraped_data.get("quizzes") or {}).get("quizzes_with_results") or []
        if isinstance(quiz, dict)
    }

    return [
        item
        for item in all_gradebook_items
        if (
            str(item.get("course", "")).strip().lower(),
            str(item.get("type", "")).strip().lower(),
            str(item.get("name", "")).strip().lower(),
        )
        not in quiz_keys
    ]


def build_grade_item_key(item: Dict[str, Any], include_value: bool = False) -> str:
    """
    Build a stable comparison key for grade items.

    `include_value=True` is useful for notifications so a changed grade is
    treated as a new event.
    """
    base_parts = [
        str(item.get("course", "")).strip().lower(),
        str(item.get("type", "")).strip().lower(),
        str(item.get("name", "")).strip().lower(),
    ]

    if include_value:
        base_parts.extend(
            [
                str(item.get("student_grade", item.get("grade", ""))).strip().lower(),
                str(item.get("max_grade", "")).strip().lower(),
                str(item.get("percent", "")).strip().lower(),
                str(item.get("status", "")).strip().lower(),
            ]
        )

    return "|".join(base_parts)
