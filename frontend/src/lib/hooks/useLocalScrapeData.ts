import { useEffect, useRef, useState } from "react";
import { useAuth } from "@clerk/nextjs";

const getLocalKey = (userId: string) => `userScrapeData_${userId}`;

import { extractAllCourses, extractAllGrades } from "@/lib/data-processing";

export function mergeScrapeData(oldData: any, newData: any) {
  // Enhanced merge logic for comprehensive data tracking
  const merged = {
    ...oldData,
    lastUpdated: new Date().toISOString(),
    totalScrapes: (oldData.totalScrapes || 0) + 1
  };

  const oldCourses = oldData.courses || [];
  const newCourses = extractAllCourses(newData);
  merged.courses = Array.from(new Set([...oldCourses, ...newCourses]));

  // Enhanced merge function with metadata tracking
  function mergeByKey(
    oldArr: any[] = [],
    newArr: any[] = [],
    keyFn: (item: any) => string,
    type: string
  ) {
    const map = new Map(oldArr.map((item: any) => [keyFn(item), { ...item, firstSeen: item.firstSeen || new Date().toISOString() }]));
    let newItemsCount = 0;
    
    for (const item of newArr) {
      const key = keyFn(item);
      const existingItem = map.get(key);
      
      if (!existingItem) {
        newItemsCount++;
        map.set(
          key,
          {
            ...(typeof item === "object" && item !== null ? item : {}),
            firstSeen: new Date().toISOString(),
            lastUpdated: new Date().toISOString()
          }
        );
      } else {
        // Update existing item but preserve firstSeen
        map.set(
          key,
          {
            ...existingItem,
            ...item,
            lastUpdated: new Date().toISOString()
          }
        );
      }
    }
    
    merged[`new${type}Count`] = newItemsCount;
    return Array.from(map.values());
  }

  // Merge quizzes (both with and without results)
  const allOldQuizzes = [
    ...(oldData.quizzes || [])
  ];
  const allNewQuizzes = [
    ...(Array.isArray(newData.quizzes) ? newData.quizzes : []),
    ...(newData.quizzes?.quizzes_with_results || []),
    ...(newData.quizzes?.quizzes_without_results || [])
  ];
  merged.quizzes = mergeByKey(allOldQuizzes, allNewQuizzes, (q) => `${q.name || 'unknown'}_${q.course || 'unknown'}`, 'Quizzes');

  // Merge assignments
  merged.assignments = mergeByKey(
    oldData.assignments || [], 
    Array.isArray(newData.assignments) ? newData.assignments : (newData.assignments?.assignments || []), 
    (a) => `${a.name || 'unknown'}_${a.course || 'unknown'}`, 
    'Assignments'
  );

  // Merge grades (from quiz results plus additional gradebook activities)
  const oldGrades = oldData.grades || [];
  const newGrades = extractAllGrades(newData);
  merged.grades = mergeByKey(
    oldGrades, 
    newGrades, 
    (g) => `${g.name || 'unknown'}_${g.course || 'unknown'}_${g.type || 'grade'}`, 
    'Grades'
  );

  // Merge absences
  merged.absences = mergeByKey(
    oldData.absences || [], 
    Array.isArray(newData.absences) ? newData.absences : (newData.absences?.absences || []), 
    (a) => `${a.course || 'unknown'}_${a.date || 'unknown'}_${a.type || 'unknown'}`, 
    'Absences'
  );

  // Always take the course_registration from the latest scrape, as it's not historical data
  if (newData.course_registration) {
    merged.course_registration = newData.course_registration;
  }

  delete merged.rawData;
  return merged;
}

function readArchive(key: string) {
  try {
    const stored = localStorage.getItem(key);
    const value = stored ? JSON.parse(stored) : null;
    if (!value || typeof value !== "object" || Array.isArray(value)) return null;
    delete value.rawData;
    for (const field of ["courses", "quizzes", "assignments", "grades", "absences"]) {
      if (!Array.isArray(value[field])) delete value[field];
    }
    return value;
  } catch {
    return null;
  }
}

function fingerprint(remoteData: any, data: any) {
  let hash = 2166136261;
  function add(value: unknown) {
    const text = String(value ?? "");
    for (let index = 0; index < text.length; index++) {
      hash = Math.imul(hash ^ text.charCodeAt(index), 16777619);
    }
    hash = Math.imul(hash ^ 31, 16777619);
  }

  add(remoteData.id);
  add(remoteData.scraped_at ?? data.scraped_at);
  add(remoteData.new_items_found);
  const groups = [
    Array.isArray(data.quizzes) ? data.quizzes : data.quizzes?.quizzes_without_results,
    data.quizzes?.quizzes_with_results,
    Array.isArray(data.assignments) ? data.assignments : data.assignments?.assignments,
    Array.isArray(data.absences) ? data.absences : data.absences?.absences,
    extractAllGrades(data),
    extractAllCourses(data).map((course) => ({ course })),
    data.course_registration?.available_courses,
  ];
  for (const group of groups) {
    add(group?.length ?? 0);
    for (const item of group ?? []) {
      for (const field of ["id", "course", "name", "type", "date", "group", "status", "grade", "closed_at", "closed_at_parsed", "due_date", "submission_status", "grading_status", "fees", "hours"]) {
        add(item?.[field] ?? item?.[field.toUpperCase()]);
      }
    }
  }
  add(data.course_registration?.registration_end_date);
  return `v2:${hash >>> 0}`;
}

export function useLocalScrapeData(remoteData: any) {
  const { userId } = useAuth();
  const [archive, setArchive] = useState<{ userId: string; data: any } | null>(null);
  const inMemory = useRef<typeof archive>(null);

  useEffect(() => {
    if (!userId) {
      inMemory.current = null;
      setArchive(null);
      return;
    }
    const userKey = getLocalKey(userId);
    const oldData = inMemory.current?.userId === userId ? inMemory.current.data : readArchive(userKey);
    if (!remoteData) {
      setArchive({ userId, data: oldData });
      return;
    }

    const data = remoteData.scraped_data || remoteData;
    const scrapeId = fingerprint(remoteData, data);
    if (oldData?.lastProcessedScrapeId === scrapeId) {
      setArchive((previous) => previous?.userId === userId && previous.data?.lastProcessedScrapeId === scrapeId
        ? previous : { userId, data: oldData });
      return;
    }

    const merged = mergeScrapeData(oldData ?? {}, data);
    merged.lastProcessedScrapeId = scrapeId;
    inMemory.current = { userId, data: merged };
    setArchive(inMemory.current);
    try {
      localStorage.setItem(userKey, JSON.stringify(merged));
    } catch {
      // The current view can still render scraped data when storage is unavailable.
    }
  }, [remoteData, userId]);

  return archive && archive.userId === userId ? archive.data : null;
}
