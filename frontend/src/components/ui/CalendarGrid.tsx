"use client";

import * as React from "react";
import { DayPicker, getDefaultClassNames } from "react-day-picker";
import { cn } from "@/lib/utils";
import { ChevronLeft, ChevronRight, CalendarDays } from "lucide-react";

interface CalendarDayCellProps {
  date: Date;
  currentMonth: Date;
  selectedDate: Date | undefined;
  onSelect: (date: Date) => void;
  // Event markers for this date
  hasDeadline: boolean;
  hasExam: boolean;
  hasQuiz: boolean;
  hasEvent: boolean;
  isToday: boolean;
  isOutside: boolean;
}

function getDaysInMonth(year: number, month: number) {
  return new Date(year, month + 1, 0).getDate();
}

function getFirstDayOfMonth(year: number, month: number) {
  return new Date(year, month, 1).getDay();
}

function isSameDay(a: Date, b: Date) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function formatDateKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

interface CalendarGridProps {
  currentMonth: Date;
  selectedDate: Date;
  onSelect: (date: Date) => void;
  eventMap: Record<string, { types: Set<string> }>;
  today: Date;
}

function CalendarGrid({ currentMonth, selectedDate, onSelect, eventMap, today }: CalendarGridProps) {
  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();
  const daysInMonth = getDaysInMonth(year, month);
  const firstDay = getFirstDayOfMonth(year, month);
  const todayKey = formatDateKey(today);

  // Build 6-week grid (always show 6 rows)
  const cells: (Date | null)[] = [];

  // Fill empty cells before first day
  for (let i = 0; i < firstDay; i++) {
    cells.push(null);
  }

  // Fill days of month
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push(new Date(year, month, d));
  }

  // Fill remaining cells to complete 6 rows (42 cells)
  while (cells.length < 42) {
    cells.push(null);
  }

  const weekDays = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

  return (
    <div className="w-full">
      {/* Weekday headers */}
      <div className="grid grid-cols-7 mb-1">
        {weekDays.map((day) => (
          <div
            key={day}
            className="font-mono text-xs text-text-secondary font-bold text-center py-2"
          >
            {day}
          </div>
        ))}
      </div>

      {/* Calendar grid */}
      <div className="grid grid-cols-7 gap-px bg-state-disabled/20">
        {cells.map((date, idx) => {
          if (!date) {
            return (
              <div
                key={`empty-${idx}`}
                className="h-12 bg-background-secondary/30"
              />
            );
          }

          const dateKey = formatDateKey(date);
          const events = eventMap[dateKey];
          const hasDeadline = events?.types.has("deadline") ?? false;
          const hasExam = events?.types.has("exam") ?? false;
          const hasQuiz = events?.types.has("quiz") ?? false;
          const hasEvent = hasDeadline || hasExam || hasQuiz;

          const isSelected = isSameDay(date, selectedDate);
          const isToday = dateKey === todayKey;

          return (
            <div
              key={dateKey}
              className={`
                relative h-12 flex flex-col items-center justify-center
                cursor-pointer transition-all duration-200
                ${isSelected
                  ? "bg-accent-primary/20"
                  : "bg-background-secondary hover:bg-background-secondary/80"}
                group
              `}
              onClick={() => onSelect(date)}
              role="gridcell"
              aria-label={date.toLocaleDateString("en-US", {
                month: "long",
                day: "numeric",
                year: "numeric"
              })}
              aria-selected={isSelected}
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onSelect(date);
                }
              }}
            >
              {/* Day number */}
              <span
                className={`
                  font-mono text-sm leading-none
                  ${isSelected
                    ? "text-accent-primary font-bold"
                    : isToday
                    ? "text-state-warning font-bold"
                    : "text-text-primary group-hover:text-accent-primary"}
                  transition-colors duration-200
                `}
              >
                {date.getDate()}
              </span>

              {/* Today indicator dot */}
              {isToday && !isSelected && (
                <div className="absolute bottom-1 w-1.5 h-1.5 rounded-full bg-state-warning" />
              )}

              {/* Selected indicator */}
              {isSelected && (
                <div className="absolute bottom-1 w-1.5 h-1.5 rounded-full bg-accent-primary"
                  style={{ boxShadow: "0 0 6px rgba(137, 221, 255, 0.8)" }}
                />
              )}

              {/* RED MARK for deadline days */}
              {hasDeadline && (
                <div
                  className="absolute bottom-0 left-0 right-0 h-1 rounded-sm bg-state-error animate-pulse"
                  style={{ boxShadow: "0 0 6px rgba(244, 67, 54, 0.8)" }}
                />
              )}

              {/* Intensity lines — only show if no RED MARK */}
              {!hasDeadline && hasEvent && (
                <div className="absolute bottom-0 left-0 right-0 flex justify-center gap-0.5">
                  {hasExam && (
                    <div
                      className="h-1 w-2 rounded-sm bg-state-warning"
                      style={{ boxShadow: "0 0 4px rgba(255, 145, 0, 0.6)" }}
                    />
                  )}
                  {hasQuiz && (
                    <div
                      className="h-1 w-2 rounded-sm bg-state-success"
                      style={{ boxShadow: "0 0 4px rgba(195, 232, 141, 0.6)" }}
                    />
                  )}
                  {hasDeadline && (
                    <div
                      className="h-1 w-2 rounded-sm bg-state-error animate-pulse"
                      style={{ boxShadow: "0 0 4px rgba(244, 67, 54, 0.6)" }}
                    />
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

interface CalendarNavigationProps {
  currentMonth: Date;
  onPrevious: () => void;
  onNext: () => void;
  onToday: () => void;
}

function CalendarNavigation({ currentMonth, onPrevious, onNext, onToday }: CalendarNavigationProps) {
  const monthLabel = currentMonth.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });

  return (
    <div className="flex items-center justify-between mb-4">
      <h3
        className="font-mono text-sm md:text-base text-accent-primary font-bold"
        style={{ textShadow: "0 0 5px rgba(137, 221, 255, 0.4)" }}
      >
        {monthLabel.toUpperCase()}
      </h3>

      <div className="flex items-center gap-2">
        {/* Today button */}
        <button
          onClick={onToday}
          className="
            font-mono text-xs px-2 py-1 rounded
            bg-background-secondary border border-state-disabled/30
            text-text-secondary hover:text-accent-primary hover:border-accent-primary/50
            transition-all duration-200
          "
        >
          TODAY
        </button>

        {/* Prev month */}
        <button
          onClick={onPrevious}
          className="
            h-7 w-7 flex items-center justify-center rounded
            bg-background-secondary border border-state-disabled/30
            text-text-secondary hover:text-accent-primary hover:border-accent-primary/50
            transition-all duration-200
          "
          aria-label="Previous month"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>

        {/* Next month */}
        <button
          onClick={onNext}
          className="
            h-7 w-7 flex items-center justify-center rounded
            bg-background-secondary border border-state-disabled/30
            text-text-secondary hover:text-accent-primary hover:border-accent-primary/50
            transition-all duration-200
          "
          aria-label="Next month"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

export type { CalendarGridProps };
export { CalendarGrid, CalendarNavigation, formatDateKey, isSameDay };