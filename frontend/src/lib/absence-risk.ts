export const ABSENCE_LIMIT = 6;

export interface CourseAbsence {
  course?: string;
  courseName?: string;
  COURSE?: string;
}

export function getAbsenceRisk(absences: CourseAbsence[]) {
  const counts = new Map<string, number>();
  let maxPerCourseAbsences = 0;
  for (const absence of absences) {
    const course = absence.courseName || absence.course || absence.COURSE || "Unknown Course";
    const count = (counts.get(course) ?? 0) + 1;
    counts.set(course, count);
    maxPerCourseAbsences = Math.max(maxPerCourseAbsences, count);
  }

  return {
    maxPerCourseAbsences,
    skipsRemaining: Math.max(ABSENCE_LIMIT - maxPerCourseAbsences, 0),
    status: maxPerCourseAbsences >= ABSENCE_LIMIT ? "critical" : maxPerCourseAbsences >= 4 ? "warning" : "safe",
    courseAbsences: [...counts].map(([courseName, absences]) => ({ courseName, absences })),
  };
}
