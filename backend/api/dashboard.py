# /backend/api/dashboard.py
from fastapi import APIRouter, Depends, HTTPException
from supabase import Client
from db.supabase_client import get_supabase_client
from core.auth import get_current_clerk_id
from core.email_addresses import placeholder_email
from utils.date_processor import calculate_dashboard_stats
from utils.gradebook import extract_additional_gradebook_grades
from pydantic import BaseModel
from typing import List, Optional, Dict, Any

class DashboardStats(BaseModel):
    tasks_today: int = 0
    tasks_this_week: int = 0
    tasks_later: int = 0
    new_absences: int = 0
    recent_grades: int = 0
    total_scrapes: int = 0
    successful_scrapes: int = 0

class Grade(BaseModel):
    name: str
    course: str
    grade: str

class CourseRegistrationInfo(BaseModel):
    name: str
    group: str
    hours: str
    fees: str

class DashboardData(BaseModel):
    is_onboarded: bool
    stats: DashboardStats
    last_scrape: Optional[Dict[str, Any]] = None
    recent_grades_list: List[Grade] = []
    course_registration: Optional[Dict[str, Any]] = None

router = APIRouter()

@router.get("/dashboard", response_model=DashboardData)
def get_dashboard_data(
    clerk_user_id: str = Depends(get_current_clerk_id),
    db: Client = Depends(get_supabase_client),
    user_timezone: str = "UTC" # Default to UTC, but expect from frontend
):
    user_query = db.table('users').select('id').eq('clerk_user_id', clerk_user_id).limit(1)
    user_response = user_query.execute()
    if not user_response.data:
        try:
            db.table('users').upsert({
                'clerk_user_id': clerk_user_id,
                'email': placeholder_email(clerk_user_id),
            }, on_conflict='clerk_user_id', ignore_duplicates=True).execute()
            user_response = user_query.execute()
        except Exception:
            raise HTTPException(status_code=500, detail="Failed to create user profile") from None
    if not user_response.data:
        raise HTTPException(status_code=500, detail="Failed to create user profile")
    user_id = user_response.data[0]['id']

    creds = db.table('user_credentials').select('dulms_username, dulms_password_encrypted').eq(
        'user_id', user_id
    ).limit(1).execute().data
    is_onboarded = bool(creds and creds[0].get('dulms_username') and creds[0].get('dulms_password_encrypted'))

    if not is_onboarded:
        return DashboardData(is_onboarded=False, stats=DashboardStats())

    # 3. Get the last successful scrape
    last_scrape_response = db.table('scrape_history').select('scraped_data').eq('user_id', user_id).eq('status', 'success').order('scraped_at', desc=True).limit(1).execute()

    
    if not last_scrape_response.data:
        # No successful scrapes yet, return default data
        return DashboardData(is_onboarded=True, stats=DashboardStats(), last_scrape=None)

    last_scrape = last_scrape_response.data[0]
    scraped_data = last_scrape.get('scraped_data') or {}
    

    # 4. Use the centralized date processor to calculate dashboard stats
    stats_dict = calculate_dashboard_stats(scraped_data)
    
    # Safely extract recent grades count
    quizzes_data = scraped_data.get('quizzes') or {}
    quizzes_with_results = quizzes_data.get('quizzes_with_results', []) if isinstance(quizzes_data.get('quizzes_with_results'), list) else []
    gradebook_grades = extract_additional_gradebook_grades(scraped_data)
    
    total_scrapes = db.table('scrape_history').select('id', count='exact', head=True).eq(
        'user_id', user_id
    ).execute().count or 0
    successful_scrapes = db.table('scrape_history').select('id', count='exact', head=True).eq(
        'user_id', user_id
    ).eq('status', 'success').execute().count or 0

    # Get absences count
    new_absences = len((scraped_data.get('absences') or {}).get('absences') or [])
    
    stats = DashboardStats(
        tasks_today=stats_dict.get('tasks_today', 0),
        tasks_this_week=stats_dict.get('tasks_this_week', 0),
        tasks_later=stats_dict.get('tasks_later', 0),
        new_absences=new_absences,
        recent_grades=len(quizzes_with_results) + len(gradebook_grades),
        total_scrapes=total_scrapes,
        successful_scrapes=successful_scrapes
    )
    

    # 5. Extract recent grades list using validated data
    recent_grades_list = []
    for grade in quizzes_with_results:
        if isinstance(grade, dict):
            recent_grades_list.append(Grade(
                name=grade.get('name', ''),
                course=grade.get('course', ''),
                grade=grade.get('grade', '')
            ))
    for grade in gradebook_grades:
        if isinstance(grade, dict):
            recent_grades_list.append(Grade(
                name=grade.get('name', ''),
                course=grade.get('course', ''),
                grade=grade.get('grade', '')
            ))

    # 6. Extract course registration info
    course_registration = scraped_data.get('course_registration')


    # The frontend `useLocalScrapeData` hook expects the `scraped_data` object directly.
    # We must extract it from the full history record.
    last_scrape_data_only = scraped_data

    result = DashboardData(
        is_onboarded=True,
        stats=stats,
        last_scrape=last_scrape_data_only, # Return only the nested data object
        recent_grades_list=recent_grades_list,
        course_registration=course_registration
    )
    
    return result
