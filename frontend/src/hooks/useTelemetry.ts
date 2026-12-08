"use client";

import { useMemo } from "react";
import { useAllHistoryData, useHistoryDetail, useHistoryList } from "@/lib/hooks/useHistoryData";
import { formatCourseName, normalizeScore, parseScatterData, parseHeatmapData } from "@/utils/telemetryParsers";

type CourseRadarPoint = {
  course: string;
  score: number;
  max: number;
  rawCourse: string;
  gradedItems: number;
  assignments: number;
  absences: number;
};

type GradeItem = {
  course?: string;
  name?: string;
  grade?: string | number;
  student_grade?: string | number;
  percent?: string | number;
  max_grade?: string | number;
  firstSeen?: string;
  first_seen?: string;
  date?: string;
  closed_at?: string;
  scraped_at?: string;
};

type QuizItem = {
  course?: string;
  name?: string;
  grade?: string | number;
  date?: string;
  closed_at?: string;
  closed_at_parsed?: string;
  closed_at_display?: string;
  due_date?: string;
  firstSeen?: string;
  scraped_at?: string;
};

type AssignmentItem = {
  course?: string;
  name?: string;
  grade?: string | number;
  student_grade?: string | number;
  percent?: string | number;
  score?: string | number;
  value?: string | number;
  date?: string;
  closed_at?: string;
  closed_at_parsed?: string;
  closed_at_display?: string;
  due_date?: string;
  submitted_at?: string;
  graded_at?: string;
  firstSeen?: string;
  scraped_at?: string;
  submission_status?: string;
  grading_status?: string;
  submit_status?: string;
};

type AbsenceItem = {
  COURSE?: string;
  course?: string;
  DATE?: string;
  date?: string;
  TYPE?: string;
  type?: string;
  STATUS?: string;
  status?: string;
  firstSeen?: string;
  first_seen?: string;
  scraped_at?: string;
};

type ArchiveData = {
  courses?: string[];
  grades?: GradeItem[];
  quizzes?: QuizItem[];
  assignments?: AssignmentItem[];
  absences?: AbsenceItem[];
};

type HistoryItem = {
  id?: string;
  status?: string;
  scraped_at?: string;
  new_items_found?: number;
};

type QueryPayload = {
  archiveData: ArchiveData;
  historyData: HistoryItem[];
  latestScrapeData: LatestScrapeData | null;
};

type LatestScrapeData = {
  quizzes?: {
    courses_found_on_page?: string[];
    quizzes_with_results?: QuizItem[];
    quizzes_without_results?: QuizItem[];
  };
  assignments?: {
    courses_found_on_page?: string[];
    assignments?: AssignmentItem[];
  };
  absences?: {
    absences?: AbsenceItem[];
  };
  grades?: GradeItem[];
  gradebook?: {
    courses?: Array<{
      course_name?: string;
      activities?: Array<{
        name?: string;
        type?: string;
        student_grade?: string | number;
        max_grade?: string | number;
        percent?: string | number;
        status?: string;
      }>;
    }>;
  };
};

type TelemetryResponse = {
  radar: CourseRadarPoint[];
  scatter: {
    course: string;
    name: string;
    score: number;
    kind: "grade" | "quiz" | "assignment" | "absence";
    status?: string;
    timestamp: number;
  }[];
  heatmap: {
    date: string;
    count: number;
    items: number;
    level: 0 | 1 | 2 | 3 | 4;
    itemLevel: 0 | 1 | 2 | 3 | 4;
  }[];
};

export function useTelemetry() {
  const archive = useAllHistoryData();
  const history = useHistoryList();
  const latestSuccess = history.data?.find((mission) => mission.status.toLowerCase() === "success");
  const detail = useHistoryDetail(latestSuccess?.id ?? null);
  const data = useMemo(() => {
    if (!archive.data || !history.data) return undefined;
    return deriveTelemetry({
      archiveData: archive.data,
      historyData: history.data,
      latestScrapeData: detail.data?.scraped_data ?? null,
    });
  }, [archive.data, history.data, detail.data]);

  return { data, isLoading: archive.isLoading || history.isLoading || detail.isLoading };
}

function deriveTelemetry({ archiveData, historyData, latestScrapeData }: QueryPayload): TelemetryResponse {
  const grades = Array.isArray(archiveData?.grades) ? archiveData.grades : [];
  const quizzes = Array.isArray(archiveData?.quizzes) ? archiveData.quizzes : [];
  const assignments = Array.isArray(archiveData?.assignments) ? archiveData.assignments : [];
  const absences = Array.isArray(archiveData?.absences) ? archiveData.absences : [];
  const latestCourses = new Set<string>();
  const latestQuizzes = [
    ...(latestScrapeData?.quizzes?.quizzes_with_results || []),
    ...(latestScrapeData?.quizzes?.quizzes_without_results || []),
  ];
  const latestAssignments = latestScrapeData?.assignments?.assignments || [];
  const latestAbsences = latestScrapeData?.absences?.absences || [];
  const latestGradebookGrades: GradeItem[] = [];

  (latestScrapeData?.quizzes?.courses_found_on_page || []).forEach((course) => latestCourses.add(course));
  (latestScrapeData?.assignments?.courses_found_on_page || []).forEach((course) => latestCourses.add(course));
  (latestScrapeData?.gradebook?.courses || []).forEach((course) => {
    const courseName = course?.course_name;
    if (courseName) latestCourses.add(courseName);
    (course?.activities || []).forEach((activity) => {
      latestGradebookGrades.push({
        course: courseName,
        name: activity?.name,
        grade:
          activity?.student_grade && activity?.max_grade
            ? `${activity.student_grade}/${activity.max_grade}`
            : activity?.student_grade,
        student_grade: activity?.student_grade,
        max_grade: activity?.max_grade,
        percent: activity?.percent,
      });
    });
  });

  const latestSuccessfulScrape =
    historyData.find((mission) => String(mission?.status || "").toLowerCase() === "success")?.scraped_at ||
    historyData[0]?.scraped_at;

  const scoredByCourse = new Map<string, number[]>();
  const addScore = (courseName: string | undefined, rawScore: string | number | undefined) => {
    const score = normalizeScore(rawScore);
    if (score <= 0) return;
    const course = String(courseName || "Unknown Course");
    if (!scoredByCourse.has(course)) scoredByCourse.set(course, []);
    scoredByCourse.get(course)!.push(score);
  };

  latestGradebookGrades.forEach((grade) => {
    addScore(grade?.course, grade?.grade ?? grade?.student_grade ?? grade?.percent);
  });

  latestQuizzes.forEach((quiz) => {
    addScore(quiz?.course, quiz?.grade);
  });

  const radarSource = Array.from(latestCourses.size > 0 ? latestCourses : scoredByCourse.keys());
  const radar = radarSource.map((courseName: string) => {
    const key = String(courseName || "Unknown Course");
    const values = scoredByCourse.get(key) || [];
    const avg = values.length > 0 ? values.reduce((sum, n) => sum + n, 0) / values.length : 0;
    return {
      course: formatCourseName(key),
      rawCourse: key,
      score: Math.round(avg),
      max: 100,
      gradedItems: values.length,
      assignments: latestAssignments.filter((assignment) => assignment?.course === key).length,
      absences: latestAbsences.filter((absence) => absence?.course === key).length,
    };
  }).sort((a, b) => b.score - a.score || a.course.localeCompare(b.course));

  const scatter = parseScatterData([
    ...grades.map((grade) => ({
      kind: "grade" as const,
      course: grade?.course,
      name: grade?.name,
      grade: grade?.grade ?? grade?.student_grade ?? grade?.percent,
      date: grade?.firstSeen || grade?.first_seen || grade?.date || grade?.closed_at || grade?.scraped_at || latestSuccessfulScrape,
    })),
    ...quizzes.map((quiz) => ({
      kind: "quiz" as const,
      course: quiz?.course,
      name: quiz?.name,
      grade: quiz?.grade,
      date:
        quiz?.closed_at_parsed ||
        quiz?.closed_at ||
        quiz?.closed_at_display ||
        quiz?.due_date ||
        quiz?.date ||
        quiz?.firstSeen ||
        quiz?.scraped_at ||
        latestSuccessfulScrape,
    })),
    ...assignments.map((assignment) => ({
      kind: "assignment" as const,
      course: assignment?.course,
      name: assignment?.name,
      grade: assignment?.grade ?? assignment?.student_grade ?? assignment?.percent ?? assignment?.score ?? assignment?.value,
      status: assignment?.submission_status || assignment?.submit_status || assignment?.grading_status,
      date:
        assignment?.date ||
        assignment?.closed_at_parsed ||
        assignment?.closed_at ||
        assignment?.closed_at_display ||
        assignment?.due_date ||
        assignment?.submitted_at ||
        assignment?.graded_at ||
        assignment?.firstSeen ||
        assignment?.scraped_at ||
        latestSuccessfulScrape,
    })),
    ...[...absences, ...latestAbsences].map((absence) => ({
      kind: "absence" as const,
      course: absence?.course || absence?.COURSE,
      name: absence?.type || absence?.TYPE || "Absence",
      status: absence?.status || absence?.STATUS,
      date:
        absence?.date ||
        absence?.DATE ||
        absence?.firstSeen ||
        absence?.first_seen ||
        absence?.scraped_at ||
        latestSuccessfulScrape,
    })),
  ]);

  const heatmap = parseHeatmapData(
    historyData.map((mission) => ({
      status: mission?.status,
      scraped_at: mission?.scraped_at,
      new_items_found: mission?.new_items_found,
    }))
  );

  return { radar, scatter, heatmap };
}
