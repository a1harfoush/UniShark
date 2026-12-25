"use client";

import React, { useCallback, useMemo, useState } from "react";
import { Card } from "@/components/ui/Card";
import { CalendarGrid, CalendarNavigation, formatDateKey, isSameDay } from "@/components/ui/CalendarGrid";
import { useAllHistoryData } from "@/lib/hooks/useHistoryData";
import { calculateTimeRemaining, filterUpcomingTargets } from "@/lib/data-processing";
import Link from "next/link";
import { addDays, format, parseISO, startOfDay } from "date-fns";

type EventType = "deadline" | "exam" | "quiz";

const EVENT_COLORS: Record<EventType, { bg: string; glow: string; label: string; line: string }> = {
  deadline: { bg: "bg-state-error", glow: "rgba(244, 67, 54, 0.8)", label: "DEADLINE", line: "rgba(244, 67, 54, 1)" },
  exam: { bg: "bg-state-warning", glow: "rgba(255, 145, 0, 0.6)", label: "EXAM", line: "rgba(255, 145, 0, 1)" },
  quiz: { bg: "bg-state-success", glow: "rgba(195, 232, 141, 0.6)", label: "QUIZ", line: "rgba(195, 232, 141, 1)" },
};

function parseFlexibleDate(dateStr: string): Date | null {
  if (!dateStr) return null;
  try {
    const date = parseISO(dateStr);
    if (!isNaN(date.getTime())) return date;
  } catch {
    // fallback
  }
  try {
    const date = new Date(dateStr);
    if (!isNaN(date.getTime())) return date;
  } catch {
    // fallback
  }
  return null;
}

export default function CalendarPage() {
  const { data: allHistoryData } = useAllHistoryData();
  const today = startOfDay(new Date());
  const [selectedDate, setSelectedDate] = useState<Date>(today);
  const [currentMonth, setCurrentMonth] = useState<Date>(new Date(today.getFullYear(), today.getMonth(), 1));

  const comprehensiveData = useMemo(() => {
    if (allHistoryData) {
      return {
        quizzes: allHistoryData.quizzes || [],
        assignments: allHistoryData.assignments || [],
        courses: allHistoryData.courses || [],
        absences: allHistoryData.absences || [],
      };
    }
    return null;
  }, [allHistoryData]);

  const allTargets = useMemo(() => {
    if (!comprehensiveData) return [];
    return filterUpcomingTargets(comprehensiveData, null, Infinity, Infinity, true);
  }, [comprehensiveData]);

  // Build event map: dateKey -> { types: Set }
  const eventMap = useMemo(() => {
    const map: Record<string, { types: Set<string> }> = {};
    allTargets.forEach((target) => {
      if (!target.dueDate) return;
      const date = parseFlexibleDate(target.dueAt ?? target.dueDate);
      if (!date) return;
      const key = formatDateKey(date);
      if (!map[key]) map[key] = { types: new Set() };
      const type: EventType =
        target.type === "assignment" ? "deadline" : target.type === "quiz" ? "quiz" : "quiz";
      map[key].types.add(type);
    });
    return map;
  }, [allTargets]);

  // 7-day window tasks from selected date
  const weekTargets = useMemo(() => {
    if (!allTargets.length) return [];
    const endDate = addDays(selectedDate, 7);
    return allTargets.filter((target) => {
      if (!target.dueDate) return false;
      const due = parseFlexibleDate(target.dueAt ?? target.dueDate);
      if (!due) return false;
      return due >= selectedDate && due < endDate;
    });
  }, [allTargets, selectedDate]);

  const getUrgencyColor = (dueDate?: string) => {
    if (!dueDate) return "text-text-secondary";
    const deadline = parseFlexibleDate(dueDate);
    if (!deadline) return "text-text-secondary";
    const diffMs = deadline.getTime() - selectedDate.getTime();
    const oneDayMs = 24 * 60 * 60 * 1000;
    if (diffMs <= oneDayMs) return "text-state-error";
    if (diffMs <= 2 * oneDayMs) return "text-state-warning";
    return "text-state-success";
  };

  const getTimeRemaining = (dueDate?: string) => {
    if (!dueDate) return "—";
    return calculateTimeRemaining(dueDate, selectedDate);
  };

  const isToday = isSameDay(selectedDate, today);
  const getTypeIcon = (type: string) => (type === "quiz" ? "Q" : "A");

  const goToPrevMonth = useCallback(() => {
    setCurrentMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
  }, []);

  const goToNextMonth = useCallback(() => {
    setCurrentMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
  }, []);

  const goToToday = useCallback(() => {
    const now = startOfDay(new Date());
    setSelectedDate(now);
    setCurrentMonth(new Date(now.getFullYear(), now.getMonth(), 1));
  }, []);

  return (
    <div className="min-h-screen grid-background relative">
      <div
        className="absolute inset-0 pointer-events-none opacity-10"
        style={{
          backgroundImage:
            "linear-gradient(rgba(18, 18, 18, 0.5) 50%, rgba(0, 0, 0, 0.25) 50%)",
          backgroundSize: "100% 4px",
        }}
      />

      <div className="relative z-10 p-4 md:p-6">
        {/* Header */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-4">
            <h1
              className="font-heading text-xl md:text-2xl text-text-heading"
              style={{ textShadow: "0 0 8px rgba(255, 255, 255, 0.3)" }}
            >
              {"// TACTICAL CALENDAR"}
            </h1>
            <Link
              href="/dashboard"
              className="text-sm text-accent-primary hover:text-text-heading transition-colors font-mono"
            >
              [BACK]
            </Link>
          </div>
          <div className="h-px bg-gradient-to-r from-transparent via-accent-primary to-transparent opacity-50" />
        </div>

        {/* Split layout: Calendar + 7-day Task Panel — equal 50/50 */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          {/* Left: Full Calendar Grid */}
          <Card className="hud-card relative overflow-hidden">
            <div className="absolute top-1 left-1 w-3 h-3 border-l-2 border-t-2 border-accent-primary opacity-30" />
            <div className="absolute top-1 right-1 w-3 h-3 border-r-2 border-t-2 border-accent-primary opacity-30" />
            <div className="absolute bottom-1 left-1 w-3 h-3 border-l-2 border-b-2 border-accent-primary opacity-30" />
            <div className="absolute bottom-1 right-1 w-3 h-3 border-r-2 border-b-2 border-accent-primary opacity-30" />

            <div className="p-4 md:p-6">
              {/* Calendar navigation */}
              <CalendarNavigation
                currentMonth={currentMonth}
                onPrevious={goToPrevMonth}
                onNext={goToNextMonth}
                onToday={goToToday}
              />

              {/* Full calendar grid with intensity lines */}
              <CalendarGrid
                currentMonth={currentMonth}
                selectedDate={selectedDate}
                onSelect={(date) => {
                  setSelectedDate(startOfDay(date));
                  if (
                    date.getMonth() !== currentMonth.getMonth() ||
                    date.getFullYear() !== currentMonth.getFullYear()
                  ) {
                    setCurrentMonth(new Date(date.getFullYear(), date.getMonth(), 1));
                  }
                }}
                eventMap={eventMap}
                today={today}
              />

              {/* Intensity Legend */}
              <div className="mt-4 pt-4 border-t border-state-disabled/30">
                <div className="font-mono text-xs text-text-secondary mb-3">INTENSITY KEY:</div>
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <div className="h-1 w-full rounded-sm bg-state-error animate-pulse"
                      style={{ boxShadow: "0 0 6px rgba(244, 67, 54, 0.8)" }} />
                    <span className="font-mono text-xs text-text-secondary flex-shrink-0">Deadlines (RED MARK)</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="h-1 w-8 rounded-sm bg-state-warning"
                      style={{ boxShadow: "0 0 4px rgba(255, 145, 0, 0.6)" }} />
                    <span className="font-mono text-xs text-text-secondary">Exams (Amber)</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="h-1 w-8 rounded-sm bg-state-success"
                      style={{ boxShadow: "0 0 4px rgba(195, 232, 141, 0.6)" }} />
                    <span className="font-mono text-xs text-text-secondary">Quizzes (Green)</span>
                  </div>
                </div>
              </div>
            </div>
          </Card>

          {/* Right: 7-day Task Panel */}
          <Card className="hud-card relative overflow-hidden">
            <div className="absolute top-1 left-1 w-3 h-3 border-l-2 border-t-2 border-accent-primary opacity-30" />
            <div className="absolute top-1 right-1 w-3 h-3 border-r-2 border-t-2 border-accent-primary opacity-30" />
            <div className="absolute bottom-1 left-1 w-3 h-3 border-l-2 border-b-2 border-accent-primary opacity-30" />
            <div className="absolute bottom-1 right-1 w-3 h-3 border-r-2 border-b-2 border-accent-primary opacity-30" />

            <div className="p-4 md:p-6 flex flex-col" style={{ minHeight: "500px" }}>
              {/* Panel header */}
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="font-body font-bold text-base text-text-primary">
                    {"// NEXT 7 DAYS"}
                  </h3>
                  <p className="font-mono text-xs text-text-secondary mt-0.5">
                    {format(selectedDate, "MMM d")} → {format(addDays(selectedDate, 6), "MMM d, yyyy")}
                  </p>
                </div>
                {isToday && (
                  <div className="px-2 py-1 bg-accent-primary/10 border border-accent-primary/30 rounded">
                    <span className="font-mono text-xs text-accent-primary font-bold animate-pulse">
                      TODAY
                    </span>
                  </div>
                )}
              </div>

              {/* Task list */}
              <div className="flex-1 overflow-y-auto space-y-3 max-h-[560px] pr-1 scrollbar-thin scrollbar-thumb-accent-primary scrollbar-track-background-secondary">
                {weekTargets.length === 0 ? (
                  <div className="flex items-center justify-center h-48">
                    <div className="text-center">
                      <div className="font-mono text-4xl text-text-secondary mb-3 opacity-50">✓</div>
                      <p className="font-mono text-text-secondary text-sm mb-1">
                        NO EVENTS IN THIS WINDOW
                      </p>
                      <p className="font-mono text-xs text-text-secondary opacity-60">
                        Click any date to view its 7-day window
                      </p>
                    </div>
                  </div>
                ) : (
                  weekTargets.map((target, index) => {
                    const dueDate = target.dueDate ? parseFlexibleDate(target.dueAt ?? target.dueDate) : null;
                    const isDeadline = target.type === "assignment";
                    const eventInfo = EVENT_COLORS[isDeadline ? "deadline" : "quiz"];

                    return (
                      <div
                        key={`${target.type}-${target.name}-${index}`}
                        className="p-3 rounded transition-all duration-300 hover:translate-x-1"
                        style={{
                          borderLeft: `3px solid ${eventInfo.glow}`,
                          background: `${eventInfo.glow.replace(/, [\d.]+\)$/, ", 0.05)")}`,
                        }}
                      >
                        <div className="flex items-start gap-3">
                          {/* RED MARK for deadlines */}
                          {isDeadline && (
                            <div className="flex-shrink-0 mt-0.5">
                              <div
                                className="w-3.5 h-3.5 rounded-full bg-state-error animate-pulse flex-shrink-0"
                                style={{ boxShadow: "0 0 10px rgba(244, 67, 54, 0.9)" }}
                              />
                            </div>
                          )}

                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1 flex-wrap">
                              <span className={`font-mono text-xs font-bold ${getUrgencyColor(target.dueAt ?? target.dueDate)}`}>
                                {getTypeIcon(target.type)}:
                              </span>
                              <span className={`font-mono text-xs font-bold ${getUrgencyColor(target.dueAt ?? target.dueDate)}`}>
                                {getTimeRemaining(target.dueAt ?? target.dueDate)}
                              </span>
                              {isDeadline && (
                                <span
                                  className="font-mono text-[10px] px-1.5 py-0.5 rounded font-bold"
                                  style={{
                                    background: "rgba(244, 67, 54, 0.2)",
                                    color: "rgba(244, 67, 54, 1)",
                                  }}
                                >
                                  DEADLINE
                                </span>
                              )}
                            </div>
                            <h4 className="font-mono text-sm text-text-primary font-bold mb-1 leading-tight">
                              {target.name}
                            </h4>
                            <p className="font-mono text-xs text-text-secondary">
                              📚 {target.course}
                            </p>
                            {dueDate && (
                              <p className="font-mono text-xs text-accent-primary mt-1">
                                📅 {format(dueDate, "MMM d, yyyy")}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Summary footer */}
              <div className="mt-4 pt-3 border-t border-state-disabled/30">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs text-text-secondary">
                    TOTAL EVENTS:
                  </span>
                  <span className="font-mono text-xs text-accent-primary font-bold">
                    {weekTargets.length}
                  </span>
                </div>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}