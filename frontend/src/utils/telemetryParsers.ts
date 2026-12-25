import { parse as parseDate, isValid } from "date-fns";

export type RawScore = string | number | null | undefined;

export type ScatterInput = {
  COURSE?: string;
  course?: string;
  NAME?: string;
  name?: string;
  GRADE?: RawScore;
  grade?: RawScore;
  DATE?: string;
  date?: string;
  closed_at?: string;
  closed_at_parsed?: string;
  closed_at_display?: string;
  due_date?: string;
  due_date_obj?: string;
  date_display?: string;
  firstSeen?: string;
  first_seen?: string;
  submitted_at?: string;
  graded_at?: string;
  created_at?: string;
  updated_at?: string;
  timestamp?: string;
  scraped_at?: string;
  closedAt?: string;
  max_grade?: RawScore;
  student_grade?: RawScore;
  percent?: RawScore;
  score?: RawScore;
  value?: RawScore;
  kind?: "grade" | "quiz" | "assignment" | "absence";
  status?: string;
  type?: string;
};

export type MissionLogInput = {
  timestamp?: string;
  scraped_at?: string;
  status?: string;
  new_items_found?: number;
};

export type ScatterPoint = {
  course: string;
  name: string;
  score: number;
  kind: "grade" | "quiz" | "assignment" | "absence";
  status?: string;
  timestamp: number;
};

export type HeatmapPoint = {
  date: string;
  count: number;
  items: number;
  level: 0 | 1 | 2 | 3 | 4;
  itemLevel: 0 | 1 | 2 | 3 | 4;
};

const makeLocalDateKey = (date: Date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const parseRelativeDate = (value: string): Date | null => {
  const relativeMatch = value.match(/Will be closed after:.*?(\d+)\s*days?.*?(\d+)\s*hours?/i);
  if (!relativeMatch) return null;

  const days = Number.parseInt(relativeMatch[1], 10);
  const hours = Number.parseInt(relativeMatch[2], 10);
  if (!Number.isFinite(days) || !Number.isFinite(hours)) return null;

  const date = new Date();
  date.setDate(date.getDate() + days);
  date.setHours(date.getHours() + hours);
  return date;
};

const normalizeDateString = (rawDate: string): string => {
  return rawDate
    .replace(/\n/g, " ")
    .replace(/^Closed at:\s*/i, "")
    .replace(/^Due Date:\s*/i, "")
    .replace(/^Submitted at:\s*/i, "")
    .replace(/^Graded at:\s*/i, "")
    .replace(/^[A-Za-z]{3},\s*/, "")
    .trim();
};

const parseFlexibleDate = (rawDate: string): Date | null => {
  const value = normalizeDateString(rawDate);
  if (!value || value === "-" || value.toLowerCase() === "unknown" || value.toLowerCase() === "n/a") return null;

  const relativeDate = parseRelativeDate(value);
  if (relativeDate) return relativeDate;

  const formatsToTry = [
    "dd/MM/yyyy h:mm a",
    "d/M/yyyy h:mm a",
    "MM/dd/yyyy h:mm a",
    "M/d/yyyy h:mm a",
    "dd/MM/yyyy 'at' h:mm a",
    "d/M/yyyy 'at' h:mm a",
    "MM/dd/yyyy 'at' h:mm a",
    "M/d/yyyy 'at' h:mm a",
    "dd/MM/yyyy, h:mm a",
    "d/M/yyyy, h:mm a",
    "MM/dd/yyyy, h:mm a",
    "M/d/yyyy, h:mm a",
    "dd/MM/yyyy",
    "d/M/yyyy",
    "MM/dd/yyyy",
    "M/d/yyyy",
    "MMM d, yyyy h:mm a",
    "MMMM d, yyyy h:mm a",
    "MMM d, yyyy 'at' h:mm a",
    "MMMM d, yyyy 'at' h:mm a",
    "yyyy-MM-dd HH:mm:ss",
    "yyyy-MM-dd HH:mm",
    "yyyy-MM-dd",
  ];

  for (const format of formatsToTry) {
    const parsed = parseDate(value, format, new Date());
    if (isValid(parsed)) return parsed;
  }

  const nativeDate = new Date(value);
  if (isValid(nativeDate)) return nativeDate;

  return null;
};

export function normalizeScore(rawScore: RawScore): number {
  if (rawScore === null || rawScore === undefined || rawScore === "") return 0;

  const scoreStr = String(rawScore).trim();
  const lowered = scoreStr.toLowerCase();
  if (lowered === "not graded yet" || lowered === "not graded" || lowered === "-" || lowered === "--") return 0;
  if (lowered === "passed") return 100;

  if (scoreStr.includes("/")) {
    const cleanStr = scoreStr.replace(/[A-Za-z]/g, "").trim();
    const [earnedRaw, totalRaw] = cleanStr.split("/");
    const earned = Number.parseFloat((earnedRaw || "").trim());
    const total = Number.parseFloat((totalRaw || "").trim());
    if (Number.isFinite(earned) && Number.isFinite(total) && total > 0) {
      return Math.round((earned / total) * 100);
    }
  }

  const numeric = Number.parseFloat(scoreStr.replace("%", "").trim());
  return Number.isFinite(numeric) ? numeric : 0;
}

export function formatCourseName(rawCourse?: string): string {
  const course = String(rawCourse || "Unknown Course").trim();
  return course.split("-")[1]?.trim() || course;
}

export function parseScatterData(gradesArray: ScatterInput[] = []): ScatterPoint[] {
  const twoMonthsAgo = new Date();
  const today = new Date();
  today.setHours(23, 59, 59, 999);
  twoMonthsAgo.setMonth(twoMonthsAgo.getMonth() - 2);
  twoMonthsAgo.setHours(0, 0, 0, 0);

  const points = gradesArray
    .map((item) => {
      const rawDate =
        item.DATE ||
        item.date ||
        item.closed_at ||
        item.closed_at_parsed ||
        item.closed_at_display ||
        item.due_date ||
        item.due_date_obj ||
        item.date_display ||
        item.closedAt ||
        item.firstSeen ||
        item.first_seen ||
        item.submitted_at ||
        item.graded_at ||
        item.created_at ||
        item.updated_at ||
        item.timestamp ||
        item.scraped_at;
      if (!rawDate || rawDate === "-") return null;

      const parsedDate = parseFlexibleDate(String(rawDate));
      if (!parsedDate) return null;
      if (parsedDate < twoMonthsAgo) return null;
      if (parsedDate > today) return null;

      const rawCourse = item.COURSE || item.course || "Unknown Course";
      const kind = item.kind || "grade";
      const parsedScore = normalizeScore(item.GRADE ?? item.grade ?? item.percent ?? item.student_grade ?? item.score ?? item.value);
      if ((kind === "grade" || kind === "quiz") && parsedScore <= 0) return null;

      const point: ScatterPoint = {
        course: formatCourseName(rawCourse),
        name: item.NAME || item.name || "Untitled",
        score: kind === "absence" ? 8 : kind === "assignment" && parsedScore <= 0 ? 45 : parsedScore,
        kind,
        status: item.status || item.type,
        timestamp: parsedDate.getTime(),
      };
      return point;
    })
    .filter((item): item is ScatterPoint => item !== null);

  return points.sort((a, b) => a.timestamp - b.timestamp);
}

export function parseHeatmapData(missionLogs: MissionLogInput[] = []): HeatmapPoint[] {
  const dailyCounts: Record<string, number> = {};
  const dailyItems: Record<string, number> = {};

  missionLogs.forEach((log) => {
    const timestamp = String(log.timestamp || log.scraped_at || "");
    if (!timestamp) return;

    const bracketMatch = timestamp.match(/\[(.*?),\s/);
    const normalizedRawDate = bracketMatch?.[1] || timestamp;
    const date = parseFlexibleDate(normalizedRawDate);
    if (!date) return;

    const dateKey = makeLocalDateKey(date);
    dailyCounts[dateKey] = (dailyCounts[dateKey] || 0) + 1;
    dailyItems[dateKey] = (dailyItems[dateKey] || 0) + Math.max(0, Number(log.new_items_found) || 0);
  });

  return Object.keys(dailyCounts)
    .sort((a, b) => (a < b ? -1 : 1))
    .map((date) => {
      const count = dailyCounts[date];
      const items = dailyItems[date] || 0;
      const level: 0 | 1 | 2 | 3 | 4 = count > 10 ? 4 : count > 5 ? 3 : count > 2 ? 2 : count > 0 ? 1 : 0;
      const itemLevel: 0 | 1 | 2 | 3 | 4 = items > 20 ? 4 : items > 10 ? 3 : items > 4 ? 2 : items > 0 ? 1 : 0;
      return { date, count, items, level, itemLevel };
    });
}
