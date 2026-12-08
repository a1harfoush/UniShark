# /backend/api/history.py
from fastapi import APIRouter, Depends, HTTPException, Query
from supabase import Client
from db.supabase_client import get_supabase_client
from core.auth import get_current_user_id
from utils.gradebook import extract_additional_gradebook_grades
from pydantic import BaseModel
from typing import List, Optional, Dict, Any
from datetime import datetime

class HistoryItem(BaseModel):
    id: str
    scraped_at: datetime
    status: str
    new_items_found: int
    log_message: Optional[str] = None

class HistoryDetail(BaseModel):
    scraped_data: Dict[str, Any]

class OverallStats(BaseModel):
    total_courses: int
    total_quizzes: int
    total_assignments: int
    total_scrapes: int = 0

router = APIRouter()

@router.get("/history", response_model=List[HistoryItem])
def get_scrape_history(
    user_id: str = Depends(get_current_user_id),
    db: Client = Depends(get_supabase_client),
    limit: int = Query(100, ge=1, le=200),
    offset: int = Query(0, ge=0),
):

    # 2. Fetch history for that user, ordered by most recent
    history_response = db.table('scrape_history').select('id, scraped_at, status, new_items_found, log_message').eq('user_id', user_id).order('scraped_at', desc=True).order('id', desc=True).range(offset, offset + limit - 1).execute()

    return history_response.data or []

@router.get("/history/stats", response_model=OverallStats)
def get_overall_stats(
    user_id: str = Depends(get_current_user_id),
    db: Client = Depends(get_supabase_client)
):

    total_courses = set()
    total_quizzes = total_assignments = 0
    offset = 0
    while True:
        rows = db.table('scrape_history').select(
            'scraped_data->quizzes->courses_found_on_page, '
            'assignment_courses:scraped_data->assignments->courses_found_on_page, '
            'scraped_data->gradebook->courses, scraped_data->quizzes->total_quizzes_found, '
            'scraped_data->assignments->total_assignments_found'
        ).eq('user_id', user_id).eq('status', 'success').order('scraped_at', desc=True).order('id').range(
            offset, offset + 199
        ).execute().data or []
        for item in rows:
            total_courses.update(item.get('courses_found_on_page') or [])
            total_courses.update(item.get('assignment_courses') or [])
            total_courses.update(
                course['course_name'] for course in (item.get('courses') or [])
                if isinstance(course, dict) and course.get('course_name')
            )
            total_quizzes += item.get('total_quizzes_found') or 0
            total_assignments += item.get('total_assignments_found') or 0
        if len(rows) < 200:
            break
        offset += len(rows)

    total_scrapes_response = db.table('scrape_history').select('id', count='exact', head=True).eq('user_id', user_id).execute()
    total_scrapes = total_scrapes_response.count if total_scrapes_response.count is not None else offset

    return OverallStats(
        total_courses=len(total_courses),
        total_quizzes=total_quizzes,
        total_assignments=total_assignments,
        total_scrapes=total_scrapes,
    )

class AllData(BaseModel):
    courses: List[str]
    quizzes: List[Dict[str, Any]]
    assignments: List[Dict[str, Any]]
    absences: List[Dict[str, Any]]
    grades: List[Dict[str, Any]]

@router.get("/history/get-all-data-archive", response_model=AllData)
def get_all_data(
    user_id: str = Depends(get_current_user_id),
    db: Client = Depends(get_supabase_client)
):

    all_history_response = db.table('scrape_history').select('scraped_data, scraped_at').eq('user_id', user_id).eq('status', 'success').order('scraped_at', desc=True).order('id').limit(200).execute()

    all_courses = set()
    all_quizzes = {}
    all_assignments = {}
    all_absences = {}
    all_grades = {}

    for item in reversed(all_history_response.data or []):
        data = item.get('scraped_data', {})
        scraped_at = item.get('scraped_at')
        if data:
            if data.get('quizzes'):
                if 'courses_found_on_page' in data['quizzes']:
                    all_courses.update(data['quizzes']['courses_found_on_page'])
                for quiz in data['quizzes'].get('quizzes_with_results', []) + data['quizzes'].get('quizzes_without_results', []):
                    enriched_quiz = dict(quiz)
                    if scraped_at:
                        enriched_quiz.setdefault('firstSeen', scraped_at)
                        enriched_quiz.setdefault('scraped_at', scraped_at)
                    all_quizzes[(quiz.get('name'), quiz.get('course'))] = enriched_quiz
            
            if data.get('assignments'):
                if 'courses_found_on_page' in data['assignments']:
                    all_courses.update(data['assignments']['courses_found_on_page'])
                for assignment in data['assignments'].get('assignments', []):
                    enriched_assignment = dict(assignment)
                    if scraped_at:
                        enriched_assignment.setdefault('firstSeen', scraped_at)
                        enriched_assignment.setdefault('scraped_at', scraped_at)
                    all_assignments[(assignment.get('name'), assignment.get('course'))] = enriched_assignment

            if (data.get('gradebook') or {}).get('courses'):
                all_courses.update(
                    course.get('course_name')
                    for course in data['gradebook']['courses']
                    if isinstance(course, dict) and course.get('course_name')
                )

            for grade in extract_additional_gradebook_grades(data):
                enriched_grade = dict(grade)
                if scraped_at:
                    enriched_grade.setdefault('firstSeen', scraped_at)
                    enriched_grade.setdefault('scraped_at', scraped_at)
                grade_key = f"{grade.get('course', '')}|{grade.get('type', '')}|{grade.get('name', '')}"
                all_grades[grade_key] = enriched_grade
            
            # Add absences aggregation
            if (data.get('absences') or {}).get('absences'):
                for absence in data['absences']['absences']:
                    enriched_absence = dict(absence)
                    if scraped_at:
                        enriched_absence.setdefault('firstSeen', scraped_at)
                        enriched_absence.setdefault('scraped_at', scraped_at)
                    # Create unique key for absence (course + date + type to avoid duplicates)
                    absence_key = f"{absence.get('course', '')}-{absence.get('date', '')}-{absence.get('type', '')}"
                    all_absences[absence_key] = enriched_absence

    return AllData(
        courses=sorted(list(all_courses)),
        quizzes=list(all_quizzes.values()),
        assignments=list(all_assignments.values()),
        absences=list(all_absences.values()),
        grades=list(all_grades.values())
    )

@router.get("/history/{scrape_id}", response_model=HistoryDetail)
def get_scrape_history_detail(
    scrape_id: str,
    user_id: str = Depends(get_current_user_id),
    db: Client = Depends(get_supabase_client)
):

    # 2. Fetch the specific history entry scoped to the authenticated user (same 404 on missing or foreign ID)
    detail_response = db.table('scrape_history').select('scraped_data').eq('id', scrape_id).eq('user_id', user_id).limit(1).execute()

    if not detail_response.data:
        raise HTTPException(status_code=404, detail="History record not found")

    return detail_response.data[0]
