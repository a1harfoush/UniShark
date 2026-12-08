"use client";

import { useMemo } from "react";
import {
  CartesianGrid,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useTelemetry } from "@/hooks/useTelemetry";
import { Card } from "@/components/ui/Card";

type ScatterTooltipPoint = {
  course: string;
  name: string;
  score: number;
  kind: "grade" | "quiz" | "assignment" | "absence";
  status?: string;
  timestamp: number;
  plotTimestamp: number;
};

const seriesConfig = {
  grade: { label: "GRADES", color: "#89DDFF" },
  quiz: { label: "QUIZZES", color: "#FFD166" },
  assignment: { label: "ASSIGNMENTS", color: "#C3E88D" },
  absence: { label: "ABSENCES", color: "#FF5370" },
};

function ScatterTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{ payload: ScatterTooltipPoint }>;
}) {
  if (active && payload && payload.length) {
    const points = payload
      .map((entry) => entry.payload as ScatterTooltipPoint)
      .filter((point, index, array) =>
        array.findIndex(
          (candidate) =>
            candidate.kind === point.kind &&
            candidate.name === point.name &&
            candidate.course === point.course &&
            candidate.timestamp === point.timestamp
        ) === index
      )
      .sort((a, b) => a.score - b.score || a.kind.localeCompare(b.kind));

    return (
      <div className="bg-[#1A1A1D]/90 border border-[#89DDFF] p-3 rounded backdrop-blur-sm">
        {points.map((data, index) => (
          <div key={`${data.kind}-${data.course}-${data.name}-${data.timestamp}`}>
            {index > 0 && <div className="my-2 h-px bg-[#89DDFF]/20" />}
            <p className="text-[#89DDFF] text-xs font-mono">{`> ${data.course}`}</p>
            <p className="text-white text-sm font-bold">{data.name}</p>
            <p className="text-[#C3E88D] text-xs font-mono">{`TYPE: ${data.kind.toUpperCase()}`}</p>
            <p className="text-text-secondary text-xs font-mono">
              {new Date(data.timestamp).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}
            </p>
            {(data.kind === "grade" || data.kind === "quiz" || data.score > 0) && (
              <p className="text-[#C3E88D] text-xs font-mono">{`SCORE: ${data.score}%`}</p>
            )}
            {data.status && <p className="text-text-secondary text-xs font-mono">{`STATUS: ${data.status}`}</p>}
          </div>
        ))}
      </div>
    );
  }
  return null;
}

export default function GradeScatter() {
  const { data, isLoading } = useTelemetry();
  const rawScatterData = useMemo(() => data?.scatter || [], [data?.scatter]);
  const now = useMemo(() => {
    const date = new Date();
    date.setHours(23, 59, 59, 999);
    return date;
  }, []);
  const twoMonthsAgo = useMemo(() => {
    const date = new Date(now);
    date.setMonth(date.getMonth() - 2);
    date.setHours(0, 0, 0, 0);
    return date;
  }, [now]);
  const scatterData = useMemo(() => {
    const grouped = new Map<string, number>();
    return rawScatterData.map((point) => {
      const dayKey = new Date(point.timestamp).toDateString();
      const groupIndex = grouped.get(dayKey) || 0;
      grouped.set(dayKey, groupIndex + 1);

      return {
        ...point,
        plotTimestamp: point.timestamp + groupIndex * 90 * 60 * 1000,
      };
    });
  }, [rawScatterData]);
  const monthTicks = useMemo(() => {
    const ticks = [twoMonthsAgo.getTime()];
    const cursor = new Date(twoMonthsAgo.getFullYear(), twoMonthsAgo.getMonth() + 1, 1);
    while (cursor < now) {
      ticks.push(cursor.getTime());
      cursor.setMonth(cursor.getMonth() + 1);
    }
    ticks.push(now.getTime());
    return Array.from(new Set(ticks));
  }, [now, twoMonthsAgo]);
  const grades = scatterData.filter((point) => point.kind === "grade");
  const quizzes = scatterData.filter((point) => point.kind === "quiz");
  const assignments = scatterData.filter((point) => point.kind === "assignment");
  const absences = scatterData.filter((point) => point.kind === "absence");

  if (isLoading) {
    return (
      <Card className="p-6">
        <div className="text-accent-primary animate-pulse font-mono">&gt; PLOTTING_TRAJECTORY...</div>
      </Card>
    );
  }

  return (
    <Card className="p-4 md:p-6 h-[560px] flex flex-col">
      <div className="mb-4 flex flex-col gap-2 md:flex-row md:items-start md:justify-between">
        <div>
          <h2 className="font-heading text-[#89DDFF]">&gt; ACADEMIC_TRAJECTORY</h2>
          <p className="mt-1 font-mono text-[11px] text-text-secondary">
            Last two months of grades, assignment checkpoints, and absence records.
          </p>
        </div>
        <div className="flex flex-wrap gap-3 font-mono text-[10px] text-text-secondary">
          {Object.entries(seriesConfig).map(([key, config]) => (
            <span key={key} className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: config.color }} />
              {config.label}
            </span>
          ))}
        </div>
      </div>
      {scatterData.length === 0 ? (
        <div className="flex flex-1 items-center justify-center text-center font-mono text-xs text-text-secondary">
          &gt; No academic events found in the last two months
        </div>
      ) : (
        <div className="min-h-0 flex-1">
          <ResponsiveContainer width="100%" height="100%">
            <ScatterChart margin={{ top: 24, right: 32, bottom: 34, left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#4A4A4D" opacity={0.5} />
              <XAxis
                dataKey="plotTimestamp"
                type="number"
                domain={[twoMonthsAgo.getTime(), now.getTime()]}
                ticks={monthTicks}
                tickFormatter={(unixTime) =>
                  new Date(unixTime).toLocaleDateString(undefined, { month: "short", day: "numeric" })
                }
                stroke="#9CA3AF"
                tick={{ fontSize: 12, fill: "#9CA3AF", fontFamily: "monospace" }}
              />
              <YAxis
                dataKey="score"
                type="number"
                domain={[0, 100]}
                ticks={[0, 25, 50, 75, 100]}
                stroke="#9CA3AF"
                tick={{ fontSize: 12, fill: "#9CA3AF", fontFamily: "monospace" }}
              />
              <Tooltip content={<ScatterTooltip />} cursor={{ strokeDasharray: "3 3", stroke: "#89DDFF" }} />
              <Scatter
                name="Grades"
                data={grades}
                fill={seriesConfig.grade.color}
                style={{ filter: "drop-shadow(0px 0px 5px rgba(137, 221, 255, 0.8))" }}
              />
              <Scatter
                name="Quizzes"
                data={quizzes}
                fill={seriesConfig.quiz.color}
                shape="diamond"
                style={{ filter: "drop-shadow(0px 0px 5px rgba(255, 209, 102, 0.8))" }}
              />
              <Scatter
                name="Assignments"
                data={assignments}
                fill={seriesConfig.assignment.color}
                shape="triangle"
                style={{ filter: "drop-shadow(0px 0px 5px rgba(195, 232, 141, 0.65))" }}
              />
              <Scatter
                name="Absences"
                data={absences}
                fill={seriesConfig.absence.color}
                shape="cross"
                style={{ filter: "drop-shadow(0px 0px 5px rgba(255, 83, 112, 0.7))" }}
              />
            </ScatterChart>
          </ResponsiveContainer>
        </div>
      )}
    </Card>
  );
}
