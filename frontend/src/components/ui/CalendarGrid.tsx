"use client";

import * as React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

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
                className="h-12 bg-background-secondary/20"
                aria-hidden="true"
              />
            );
          }

          const dateKey = formatDateKey(date);
          const events = eventMap[dateKey];
          const hasDeadline = events?.types.has("deadline") ?? false;
          const hasExam = events?.types.has("exam") ?? false;
          const hasQuiz = events?.types.has("quiz") ?? false;

          const isSelected = isSameDay(date, selectedDate);
          const isToday = dateKey === todayKey;

          return (
            <div
              key={dateKey}
              className={`
                relative h-12 flex flex-col items-center justify-center
                cursor-pointer transition-all duration-200 z-10
                ${isSelected
                  ? "bg-accent-primary/20 ring-1 ring-accent-primary/40"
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
                  font-mono text-sm leading-none select-none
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

              {/* Today indicator dot — shown when not selected */}
              {isToday && !isSelected && (
                <div className="absolute bottom-0.5 w-1.5 h-1.5 rounded-full bg-state-warning shadow-[0_0_6px_rgba(255,145,0,0.8)]" />
              )}

              {/* Selected ring indicator */}
              {isSelected && (
                <div className="absolute bottom-0.5 w-1.5 h-1.5 rounded-full bg-accent-primary shadow-[0_0_8px_rgba(137,221,255,0.9)]" />
              )}

              {/* RED MARK — deadline: always on top, full-width bottom bar */}
              {hasDeadline && (
                <div
                  className="absolute bottom-0 left-0 right-0 h-1 rounded-sm bg-state-error animate-pulse z-20"
                  style={{ boxShadow: "0 0 8px rgba(244, 67, 54, 0.9)" }}
                />
              )}

              {/* Intensity lines — shown only when no RED MARK */}
              {!hasDeadline && (hasExam || hasQuiz) && (
                <div className="absolute bottom-0.5 left-0 right-0 flex justify-center gap-0.5 z-20">
                  {hasExam && (
                    <div
                      className="h-1 w-2 rounded-sm bg-state-warning"
                      style={{ boxShadow: "0 0 4px rgba(255, 145, 0, 0.7)" }}
                    />
                  )}
                  {hasQuiz && (
                    <div
                      className="h-1 w-2 rounded-sm bg-state-success"
                      style={{ boxShadow: "0 0 4px rgba(195, 232, 141, 0.7)" }}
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
          type="button"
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
          type="button"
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
          type="button"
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