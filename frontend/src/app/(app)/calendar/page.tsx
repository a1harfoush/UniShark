"use client";

import React, { useMemo, useState } from "react";
import { Card } from "@/components/ui/Card";
import { Calendar } from "@/components/ui/Calendar";
import { useAllHistoryData } from "@/lib/hooks/useHistoryData";
import { filterUpcomingTargets } from "@/lib/data-processing";
import Link from "next/link";
import { addDays, isSameDay, parseISO, format } from "date-fns";
import { useDashboardData } from "@/lib/hooks/useDashboardData";
import type { UpcomingTarget } from "@/lib/data-processing";

type EventType = "deadline" | "exam" | "quiz";

interface CalendarEvent {
  date: Date;
  type: EventType;
  target: UpcomingTarget;
}

// Color map for event types
const EVENT_COLORS: Record<EventType, { bg: string; glow: string; label: string }> = {
  deadline: { bg: "bg-state-error", glow: "rgba(244, 67, 54, 0.6)", label: "DEADLINE" },
  exam: { bg: "bg-state-warning", glow: "rgba(255, 145, 0, 0.6)", label: "EXAM" },
  quiz: { bg: "bg-state-success", glow: "rgba(195, 232, 141, 0.6)", label: "QUIZ" },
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
  // Try manual parsing
  const cleaned = String(dateStr).trim();
  const parts = cleaned.split(/[\/,\s\-]+/);
  if (parts.length >= 2) {
    try {
      const date = new Date(cleaned);
      if (!isNaN(date.getTime())) return date;
    } catch {
      // fall through
    }
  }
  return null;
}

export default function CalendarPage() {
  const { data: allHistoryData } = useAllHistoryData();
  const { dashboardData } = useDashboardData();
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());

  // Build comprehensive data object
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

  // Get all tasks for the year (for intensity lines) — 365 days ahead
  const allTargets = useMemo(() => {
    if (!comprehensiveData) return [];
    return filterUpcomingTargets(comprehensiveData, null, 365);
  }, [comprehensiveData]);

  // Get 7-day window tasks from selected date
  const weekTargets = useMemo(() => {
    if (!allTargets.length) return [];
    const endDate = addDays(selectedDate, 7);
    return allTargets.filter((target) => {
      if (!target.dueDate) return false;
      const due = parseFlexibleDate(target.dueDate);
      if (!due) return false;
      return due >= selectedDate && due <= endDate;
    });
  }, [allTargets, selectedDate]);

  // Build events map (date → events) for intensity lines
  const eventMap = useMemo(() => {
    const map: Record<string, CalendarEvent[]> = {};
    allTargets.forEach((target) => {
      if (!target.dueDate) return;
      const date = parseFlexibleDate(target.dueDate);
      if (!date) return;
      const key = format(date, "yyyy-MM-dd");
      if (!map[key]) map[key] = [];
      const type: EventType =
        target.type === "assignment" ? "deadline" : target.type === "quiz" ? "quiz" : "quiz";
      map[key].push({ date, type, target });
    });
    return map;
  }, [allTargets]);

  const getEventsForDate = (date: Date) => {
    const key = format(date, "yyyy-MM-dd");
    return eventMap[key] || [];
  };

  const hasDeadline = (date: Date) => {
    const events = getEventsForDate(date);
    return events.some((e) => e.type === "deadline");
  };

  const getIntensityLines = (date: Date) => {
    const events = getEventsForDate(date);
    if (!events.length) return null;
    return events;
  };

  const getUrgencyColor = (dueDate?: string) => {
    if (!dueDate) return "text-text-secondary";
    const now = new Date();
    const deadline = parseFlexibleDate(dueDate);
    if (!deadline) return "text-text-secondary";
    const diffMs = deadline.getTime() - now.getTime();
    const oneDayMs = 24 * 60 * 60 * 1000;
    if (diffMs <= oneDayMs) return "text-state-error";
    if (diffMs <= 2 * oneDayMs) return "text-state-warning";
    return "text-state-success";
  };

  const today = new Date();
  const isToday = isSameDay(selectedDate, today);

  const getTypeIcon = (type: string) => (type === "quiz" ? "Q" : "A");

  return (
    <div className="min-h-screen grid-background relative">
      {/* Scanline overlay */}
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
              // TACTICAL CALENDAR
            </h1>
            <div className="flex items-center gap-3">
              <Link
                href="/dashboard"
                className="text-sm text-accent-primary hover:text-text-heading transition-colors font-mono"
              >
                [BACK]
              </Link>
            </div>
          </div>
          <div className="h-px bg-gradient-to-r from-transparent via-accent-primary to-transparent opacity-50" />
        </div>

        {/* Split layout: Calendar + 7-day Task Panel */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Left: Calendar */}
          <Card className="hud-card relative overflow-hidden">
            <div className="absolute top-1 left-1 w-3 h-3 border-l-2 border-t-2 border-accent-primary opacity-30" />
            <div className="absolute top-1 right-1 w-3 h-3 border-r-2 border-t-2 border-accent-primary opacity-30" />
            <div className="absolute bottom-1 left-1 w-3 h-3 border-l-2 border-b-2 border-accent-primary opacity-30" />
            <div className="absolute bottom-1 right-1 w-3 h-3 border-r-2 border-b-2 border-accent-primary opacity-30" />

            <div className="p-4">
              {/* Intensity legend */}
              <div className="flex items-center justify-center gap-4 mb-4 pb-3 border-b border-state-disabled/30">
                {Object.entries(EVENT_COLORS).map(([type, info]) => (
                  <div key={type} className="flex items-center gap-1.5">
                    <div
                      className={`w-6 h-1.5 rounded-sm ${info.bg}`}
                      style={{ boxShadow: `0 0 6px ${info.glow}` }}
                    />
                    <span className="font-mono text-xs text-text-secondary">
                      {info.label}
                    </span>
                  </div>
                ))}
              </div>

              <Calendar
                mode="single"
                selected={selectedDate}
                onSelect={(date) => date && setSelectedDate(date)}
                className="w-full"
              />

              {/* Intensity lines under calendar — show for current month */}
              <div className="mt-4 pt-3 border-t border-state-disabled/30">
                <div className="font-mono text-xs text-text-secondary mb-2">
                  EVENT MARKERS:
                </div>
                <div className="flex flex-wrap gap-3">
                  <div className="flex items-center gap-1.5">
                    <div className="w-3 h-3 rounded-full bg-state-error animate-pulse" />
                    <span className="font-mono text-xs text-text-secondary">Deadline</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div className="w-3 h-3 rounded-full bg-state-warning" />
                    <span className="font-mono text-xs text-text-secondary">Exam</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div className="w-3 h-3 rounded-full bg-state-success" />
                    <span className="font-mono text-xs text-text-secondary">Quiz</span>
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

            <div className="p-4 flex flex-col h-full">
              {/* Panel header */}
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="font-body font-bold text-base text-text-primary">
                    // NEXT 7 DAYS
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
              <div className="flex-1 overflow-y-auto space-y-3 max-h-[480px] pr-1">
                {weekTargets.length === 0 ? (
                  <div className="flex items-center justify-center h-40">
                    <div className="text-center">
                      <div className="font-mono text-4xl text-text-secondary mb-2 opacity-50">✓</div>
                      <p className="font-mono text-text-secondary text-sm">
                        NO EVENTS IN THIS WINDOW
                      </p>
                    </div>
                  </div>
                ) : (
                  weekTargets.map((target, index) => {
                    const dueDate = target.dueDate ? parseFlexibleDate(target.dueDate) : null;
                    const isDeadline = target.type === "assignment";
                    const eventInfo = EVENT_COLORS[isDeadline ? "deadline" : "quiz"];

                    return (
                      <div
                        key={`${target.type}-${target.name}-${index}`}
                        className={`p-3 rounded border-l-4 border ${eventInfo.bg.replace("bg-", "border-")} bg-opacity-10 transition-all duration-300 hover:translate-x-1`}
                        style={{ borderLeftColor: eventInfo.glow.replace("rgba(", "rgba(").replace(", 0.6)", ", 0.8)") }}
                      >
                        <div className="flex items-start gap-3">
                          {/* RED MARK for deadlines */}
                          {isDeadline && (
                            <div className="flex-shrink-0 mt-0.5">
                              <div
                                className="w-3 h-3 rounded-full bg-state-error animate-pulse"
                                style={{ boxShadow: "0 0 8px rgba(244, 67, 54, 0.8)" }}
                              />
                            </div>
                          )}

                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <span
                                className={`font-mono text-xs font-bold ${getUrgencyColor(target.dueDate)}`}
                              >
                                {getTypeIcon(target.type)}:
                              </span>
                              <span className={`font-mono text-xs font-bold ${getUrgencyColor(target.dueDate)}`}>
                                {target.timeRemaining}
                              </span>
                              {isDeadline && (
                                <span className="font-mono text-xs px-1.5 py-0.5 rounded bg-state-error/20 text-state-error">
                                  DEADLINE
                                </span>
                              )}
                            </div>
                            <h4 className="font-mono text-sm text-text-primary font-bold mb-1 truncate">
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