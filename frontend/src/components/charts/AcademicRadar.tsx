"use client";

import { useMemo, useState } from "react";
import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import { useTelemetry } from "@/hooks/useTelemetry";

type RadarTooltipPayload = {
  value?: number;
  payload: {
    course: string;
  };
};

function CustomTerminalTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: RadarTooltipPayload[];
}) {
  if (active && payload && payload.length) {
    return (
      <div className="bg-[#1A1A1D]/90 border border-[#89DDFF]/50 p-3 rounded backdrop-blur-sm shadow-[0_0_15px_rgba(137,221,255,0.2)]">
        <p className="font-heading text-[#89DDFF] text-sm mb-1 animate-pulse">
          {`> TARGET: ${payload[0].payload.course}`}
        </p>
        <p className="font-mono text-[#C3E88D] text-xs">{`> SCORE: ${payload[0].value ?? 0}%`}</p>
        <div className="mt-2 h-px w-full bg-gradient-to-r from-transparent via-[#89DDFF] to-transparent opacity-50" />
      </div>
    );
  }
  return null;
}

export default function AcademicRadarWidget() {
  const { data, isLoading } = useTelemetry();
  const [selectedCourse, setSelectedCourse] = useState<string>("");
  const radarData = useMemo(() => data?.radar || [], [data?.radar]);
  const activeCourse = useMemo(() => {
    if (radarData.length === 0) return null;
    return radarData.find((course) => course.rawCourse === selectedCourse) || radarData[0];
  }, [radarData, selectedCourse]);

  if (isLoading) {
    return (
      <div className="bg-background-secondary/80 border border-state-disabled rounded-sm p-6 h-[400px] flex items-center justify-center">
        <div className="font-mono text-[#89DDFF] animate-pulse">&gt; CALIBRATING_RADAR_SYSTEM...</div>
      </div>
    );
  }

  return (
    <div className="bg-background-secondary/80 border border-state-disabled rounded-sm shadow-lg backdrop-blur-sm p-4 md:p-6 relative overflow-hidden h-[400px] flex flex-col">
      <div className="absolute top-2 left-2 w-3 h-3 border-l-2 border-t-2 border-accent-primary opacity-30" />
      <div className="absolute top-2 right-2 w-3 h-3 border-r-2 border-t-2 border-accent-primary opacity-30" />
      <div className="absolute bottom-2 left-2 w-3 h-3 border-l-2 border-b-2 border-accent-primary opacity-30" />
      <div className="absolute bottom-2 right-2 w-3 h-3 border-r-2 border-b-2 border-accent-primary opacity-30" />

      <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div>
          <h3
            className="font-heading text-base md:text-lg text-[#89DDFF] animate-flicker"
            style={{ textShadow: "rgba(137, 221, 255, 0.6) 0px 0px 5px" }}
          >
            &gt; ACADEMIC_THREAT_SIGNATURE
          </h3>
          <p className="mt-1 font-mono text-[11px] text-text-secondary">
            Current scrape course profile, scored from latest visible grades and quiz results.
          </p>
        </div>
        {radarData.length > 0 && (
          <select
            value={activeCourse?.rawCourse || ""}
            onChange={(event) => setSelectedCourse(event.target.value)}
            className="w-full md:w-52 rounded-sm border border-accent-primary/40 bg-background-primary px-2 py-1.5 font-mono text-xs text-text-primary outline-none transition-colors focus:border-accent-primary"
            aria-label="Select course statistics"
          >
            {radarData.map((course) => (
              <option key={course.rawCourse} value={course.rawCourse}>
                {course.course}
              </option>
            ))}
          </select>
        )}
      </div>

      {radarData.length === 0 ? (
        <div className="flex flex-1 items-center justify-center text-center font-mono text-xs text-text-secondary">
          &gt; No graded academic signal available yet
        </div>
      ) : (
        <div className="grid flex-1 grid-cols-1 gap-3 min-h-0 md:grid-cols-[1fr_150px]">
          <ResponsiveContainer width="100%" height="100%">
            <RadarChart cx="50%" cy="50%" outerRadius="70%" data={radarData}>
              <PolarGrid stroke="#4A4A4D" />
              <PolarAngleAxis
                dataKey="course"
                tick={{ fill: "#9CA3AF", fontSize: 11, fontFamily: "monospace" }}
              />
              <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
              <Tooltip content={<CustomTerminalTooltip />} />
              <Radar
                name="Score"
                dataKey="score"
                stroke="#89DDFF"
                strokeWidth={2}
                fill="#89DDFF"
                fillOpacity={0.2}
                style={{ filter: "drop-shadow(0px 0px 8px rgba(137, 221, 255, 0.6))" }}
              />
            </RadarChart>
          </ResponsiveContainer>
          <div className="grid grid-cols-3 gap-2 md:grid-cols-1">
            <div className="rounded-sm border border-accent-primary/20 bg-background-primary/50 p-2">
              <p className="font-mono text-[10px] text-text-secondary">SCORE</p>
              <p className="font-heading text-lg text-[#C3E88D]">{activeCourse?.score ?? 0}%</p>
            </div>
            <div className="rounded-sm border border-accent-primary/20 bg-background-primary/50 p-2">
              <p className="font-mono text-[10px] text-text-secondary">GRADED</p>
              <p className="font-heading text-lg text-[#89DDFF]">{activeCourse?.gradedItems ?? 0}</p>
            </div>
            <div className="rounded-sm border border-accent-primary/20 bg-background-primary/50 p-2">
              <p className="font-mono text-[10px] text-text-secondary">TASK/ABS</p>
              <p className="font-heading text-lg text-text-primary">
                {activeCourse?.assignments ?? 0}/{activeCourse?.absences ?? 0}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
