"use client";

import { useMemo } from "react";
import { useTelemetry } from "@/hooks/useTelemetry";
import { Card } from "@/components/ui/Card";

const missionLevelStyles = [
  { backgroundColor: "#111318", borderColor: "rgba(148, 163, 184, 0.12)" },
  { backgroundColor: "#0f2741", borderColor: "rgba(62, 138, 214, 0.28)" },
  { backgroundColor: "#123c66", borderColor: "rgba(76, 163, 247, 0.35)" },
  { backgroundColor: "#16558d", borderColor: "rgba(108, 187, 255, 0.42)" },
  { backgroundColor: "#1f74bf", borderColor: "rgba(164, 220, 255, 0.55)" },
] as const;

const itemLevelStyles = [
  "bg-transparent",
  "bg-[#4B6F32]",
  "bg-[#6FA444]",
  "bg-[#93CC62]",
  "bg-[#C3E88D]",
] as const;

const weekdayLabels = ["Sun", "", "Tue", "", "Thu", "", "Sat"];
const DAYS_IN_WEEK = 7;
const HEATMAP_WEEKS = 52;
const HEATMAP_WINDOW_DAYS = HEATMAP_WEEKS * DAYS_IN_WEEK - 1;

const toLocalDate = (dateKey: string) => {
  const [year, month, day] = dateKey.split("-").map(Number);
  return new Date(year, month - 1, day);
};

const toDateKey = (date: Date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const addDays = (date: Date, days: number) => {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
};

type HeatmapCell = {
  date: string;
  label: string;
  count: number;
  items: number;
  level: 0 | 1 | 2 | 3 | 4;
  itemLevel: 0 | 1 | 2 | 3 | 4;
  isToday: boolean;
};

type HeatmapWeek = {
  monthLabel: string;
  days: HeatmapCell[];
};

export default function MissionHeatmap() {
  const { data, isLoading } = useTelemetry();
  const heatmapData = useMemo(() => data?.heatmap || [], [data?.heatmap]);
  const totalMissions = heatmapData.reduce((sum, day) => sum + day.count, 0);
  const totalItems = heatmapData.reduce((sum, day) => sum + day.items, 0);
  const activeDays = heatmapData.filter((day) => day.count > 0).length;

  const weeks = useMemo(() => {
    if (heatmapData.length === 0) return [];

    const byDate = new Map(heatmapData.map((day) => [day.date, day]));
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const start = addDays(today, -HEATMAP_WINDOW_DAYS);
    start.setDate(start.getDate() - start.getDay());

    const cells: HeatmapCell[] = [];
    for (let date = start; date <= today; date = addDays(date, 1)) {
      const key = toDateKey(date);
      const activity = byDate.get(key);
      cells.push({
        date: key,
        label: date.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }),
        count: activity?.count || 0,
        items: activity?.items || 0,
        level: activity?.level || 0,
        itemLevel: activity?.itemLevel || 0,
        isToday: key === toDateKey(today),
      });
    }

    const grouped: HeatmapWeek[] = [];
    let previousMonth = -1;

    for (let index = 0; index < cells.length; index += DAYS_IN_WEEK) {
      const days = cells.slice(index, index + DAYS_IN_WEEK);
      const firstDay = toLocalDate(days[0].date);
      const monthLabel =
        firstDay.getMonth() !== previousMonth
          ? firstDay.toLocaleDateString(undefined, { month: "short" })
          : "";

      grouped.push({ monthLabel, days });
      previousMonth = firstDay.getMonth();
    }

    return grouped;
  }, [heatmapData]);

  if (isLoading) {
    return (
      <Card className="p-6">
        <div className="text-accent-primary animate-pulse font-mono">&gt; LOADING_GRID...</div>
      </Card>
    );
  }

  return (
    <Card className="relative flex min-h-[420px] flex-col p-4 md:p-6">
      <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div>
          <h2 className="font-heading text-[#89DDFF]">&gt; SCRAPE_FREQUENCY_MATRIX</h2>
          <p className="mt-1 font-mono text-[11px] text-text-secondary">
            GitHub-style mission cadence for the last 12 months. Blue shows scrape frequency, green marks newly found items.
          </p>
        </div>
        <div className="grid grid-cols-3 gap-2 font-mono text-[10px] text-text-secondary md:min-w-[280px]">
          <div className="rounded-sm border border-white/8 bg-black/15 px-2 py-2">
            <div className="text-[9px] uppercase tracking-wide">Missions</div>
            <div className="mt-1 text-sm text-[#89DDFF]">{totalMissions}</div>
          </div>
          <div className="rounded-sm border border-white/8 bg-black/15 px-2 py-2">
            <div className="text-[9px] uppercase tracking-wide">Items</div>
            <div className="mt-1 text-sm text-[#C3E88D]">{totalItems}</div>
          </div>
          <div className="rounded-sm border border-white/8 bg-black/15 px-2 py-2">
            <div className="text-[9px] uppercase tracking-wide">Active Days</div>
            <div className="mt-1 text-sm text-text-primary">{activeDays}</div>
          </div>
        </div>
      </div>

      {heatmapData.length === 0 ? (
        <div className="flex flex-1 items-center justify-center text-center font-mono text-xs text-text-secondary">
          &gt; No scrape history recorded yet
        </div>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col gap-4">
          <div className="min-h-0 overflow-x-auto pb-2">
            <div className="w-full min-w-[820px] rounded-sm border border-white/8 bg-black/10 px-3 py-3 md:min-w-[920px]">
              <div className="flex w-full">
                <div className="mr-2 grid w-8 grid-rows-7 gap-[4px] pt-[20px]">
                  {weekdayLabels.map((label, index) => (
                    <div
                      key={`${label}-${index}`}
                      className="flex items-center justify-end pr-1 font-mono text-[9px] leading-none text-text-secondary/80"
                    >
                      {label}
                    </div>
                  ))}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="mb-[4px] grid w-full gap-[4px]" style={{ gridTemplateColumns: `repeat(${weeks.length}, minmax(0, 1fr))` }}>
                    {weeks.map((week, index) => (
                      <div key={`month-${index}`} className="h-3 font-mono text-[9px] text-text-secondary/80">
                        {week.monthLabel}
                      </div>
                    ))}
                  </div>

                  <div className="grid w-full gap-[4px]" style={{ gridTemplateColumns: `repeat(${weeks.length}, minmax(0, 1fr))` }}>
                    {weeks.map((week, weekIndex) => (
                      <div key={`week-${weekIndex}`} className="grid grid-rows-7 gap-[4px]">
                        {week.days.map((day) => {
                          const missionStyle = missionLevelStyles[day.level];

                          return (
                            <div
                              key={day.date}
                              title={`${day.label}: ${day.count} mission${day.count === 1 ? "" : "s"}, ${day.items} new item${day.items === 1 ? "" : "s"}`}
                              className={`group relative aspect-square w-full rounded-[3px] border transition-all duration-150 ${
                                day.isToday ? "ring-1 ring-[#C3E88D]/80 ring-offset-1 ring-offset-background-secondary" : ""
                              } ${day.level > 0 ? "hover:scale-[1.08]" : "hover:border-white/20"}`}
                              style={missionStyle}
                            >
                              <span
                                className={`absolute inset-[2px] rounded-[2px] ${itemLevelStyles[day.itemLevel]} ${
                                  day.itemLevel > 0 ? "opacity-95" : ""
                                }`}
                              />
                              <span className="pointer-events-none absolute left-1/2 top-full z-20 mt-2 hidden w-44 -translate-x-1/2 rounded-sm border border-[#89DDFF]/40 bg-[#111318]/95 p-2 font-mono text-[10px] text-text-secondary shadow-[0_8px_24px_rgba(0,0,0,0.35)] group-hover:block">
                                <span className="block text-[#89DDFF]">{day.label}</span>
                                <span className="mt-1 block text-white">{day.count} mission{day.count === 1 ? "" : "s"}</span>
                                <span className="block text-[#C3E88D]">{day.items} new item{day.items === 1 ? "" : "s"}</span>
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 font-mono text-[10px] text-text-secondary">
            <span>Past 12 months, with today pinned to the final column.</span>
            <div className="flex flex-wrap items-center gap-4">
              <span className="inline-flex items-center gap-2">
                <span>MISSIONS</span>
                <span className="text-text-secondary/70">Less</span>
                {missionLevelStyles.map((style, index) => (
                  <span
                    key={`mission-${index}`}
                    className="h-3 w-3 rounded-[3px] border"
                    style={style}
                  />
                ))}
                <span className="text-text-secondary/70">More</span>
              </span>
              <span className="inline-flex items-center gap-2">
                <span>ITEMS</span>
                <span className="text-text-secondary/70">Less</span>
                {itemLevelStyles.map((className, index) => (
                  <span key={`item-${index}`} className={`h-3 w-3 rounded-[3px] border border-white/8 ${className}`} />
                ))}
                <span className="text-text-secondary/70">More</span>
              </span>
            </div>
          </div>
        </div>
      )}
    </Card>
  );
}
