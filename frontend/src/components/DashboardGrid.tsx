"use client";

import AcademicRadar from "@/components/charts/AcademicRadar";
import MissionHeatmap from "@/components/charts/MissionHeatmap";
import GradeScatter from "@/components/charts/GradeScatter";

export default function DashboardGrid() {
  return (
    <section className="space-y-5 mb-6 md:mb-8" aria-labelledby="telemetry-heading">
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-2">
        <div>
          <h2
            id="telemetry-heading"
            className="font-heading text-base md:text-lg text-accent-primary animate-flicker"
            style={{ textShadow: "0 0 5px rgba(137, 221, 255, 0.6)" }}
          >
            {"> MISSION_CONTROL_TELEMETRY"}
          </h2>
          <p className="font-mono text-xs text-text-secondary mt-1">
            Academic signal, trajectory, and scrape cadence from the archived data stream.
          </p>
        </div>
      </div>
      <AcademicRadar />
      <MissionHeatmap />
      <GradeScatter />
    </section>
  );
}
