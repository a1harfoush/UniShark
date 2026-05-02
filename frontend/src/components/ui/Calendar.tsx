"use client";

import * as React from "react";
import { DayPicker } from "react-day-picker";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import { ChevronLeft, ChevronRight } from "lucide-react";

function CalendarDayButton({
  className,
  ...props
}: React.ComponentProps<"button">) {
  return (
    <button
      type="button"
      className={className}
      {...props}
    />
  );
}

function Calendar({
  className,
  classNames,
  showOutsideDays = true,
  captionLayout = "label",
  ...props
}: React.ComponentProps<typeof DayPicker>) {
  return (
    <DayPicker
      showOutsideDays={showOutsideDays}
      captionLayout={captionLayout}
      className={cn("font-mono", className)}
      classNames={{
        months: "flex flex-col sm:flex-row space-y-4 sm:space-x-4 sm:space-y-0",
        month: "space-y-4",
        caption: "flex justify-center relative items-center",
        nav: "flex items-center gap-1 ml-auto absolute right-0 top-0",
        nav_button:
          "h-7 w-7 bg-transparent p-0 opacity-50 hover:opacity-100 hover:bg-background-secondary border border-state-disabled/30 rounded transition-all duration-200",
        table: "flex flex-col space-y-1 w-full border-collapse",
        head_cell:
          "font-mono text-xs text-text-secondary w-[--cell-size] font-bold text-center py-2",
        row: "flex w-full mt-2",
        cell: "h-[--cell-size] w-[--cell-size] text-center text-sm relative p-0",
        day: "h-full w-full px-0",
        day_button:
          "font-mono text-sm text-text-primary w-full h-full inline-flex items-center justify-center rounded transition-all duration-200 hover:bg-accent-primary/20 hover:text-accent-primary",
        week: "font-mono text-xs text-text-secondary",
        month_grid: "border border-state-disabled/30 rounded",
        outside: "outside text-text-secondary opacity-40",
        disabled: "disabled text-text-secondary opacity-40 line-through",
        hidden: "hidden",
        selected:
          "[&>button]:bg-accent-primary/20 [&>button]:text-accent-primary [&>button]:border-accent-primary [&>button]:border",
        today:
          "[&>button]:text-state-warning [&>button]:border-state-warning [&>button]:border",
        range_start: "[&>button]:rounded-s-(--cell-radius)",
        range_end: "[&>button]:rounded-e-(--cell-radius)",
        range_middle: "[&>button]:rounded-none",
        ...classNames,
      }}
      components={{
        Chevron: ({ orientation }) =>
          orientation === "left" ? (
            <ChevronLeft className="h-4 w-4" />
          ) : (
            <ChevronRight className="h-4 w-4" />
          ),
        DayButton: CalendarDayButton,
      }}
      {...props}
    />
  );
}

export { Calendar };