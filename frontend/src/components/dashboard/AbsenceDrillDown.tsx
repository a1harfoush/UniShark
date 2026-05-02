"use client";

import React, { useMemo } from "react";
import { Card } from "@/components/ui/Card";
import Link from "next/link";
import { useAllHistoryData } from "@/lib/hooks/useHistoryData";
import { filterUpcomingTargets } from "@/lib/data-processing";

interface AbsenceDrillDownProps {
  isScanning?: boolean;
}

interface CourseAbsences {
  courseName: string;
  absences: number;
}

export default function AbsenceDrillDown({ isScanning }: AbsenceDrillDownProps) {
  const { data: allHistoryData } = useAllHistoryData();

  const allAbsences = useMemo(() => {
    if (allHistoryData && allHistoryData.absences) {
      return allHistoryData.absences;
    }
    return [];
  }, [allHistoryData]);

  // Group absences by course
  const courseAbsences = useMemo(() => {
    const grouped: Record<string, number> = {};

    allAbsences.forEach((absence: any) => {
      const courseName = absence.courseName || absence.course || "Unknown Course";
      grouped[courseName] = (grouped[courseName] || 0) + 1;
    });

    return Object.entries(grouped).map(([courseName, absences]) => ({
      courseName,
      absences,
    })) as CourseAbsences[];
  }, [allAbsences]);

  const totalAbsences = allAbsences.length;
  const maxAbsences = 6;
  const skipsRemaining = Math.max(maxAbsences - totalAbsences, 0);

  // Overall status
  const getStatusLevel = () => {
    if (totalAbsences >= maxAbsences) return "critical";
    if (totalAbsences >= 4) return "warning";
    return "safe";
  };

  const statusLevel = getStatusLevel();

  return (
    <div className="min-h-screen grid-background relative">
      {/* Scanline overlay */}
      <div
        className="absolute inset-0 pointer-events-none opacity-10"
        style={{
          backgroundImage: 'linear-gradient(rgba(18, 18, 18, 0.5) 50%, rgba(0, 0, 0, 0.25) 50%)',
          backgroundSize: '100% 4px',
        }}
      />

      <div className="relative z-10 p-4 md:p-6 max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-4">
            <h1
              className="font-heading text-xl md:text-2xl text-text-heading"
              style={{ textShadow: '0 0 8px rgba(255, 255, 255, 0.3)' }}
            >
              // DEPRIVATION LOGIC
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

        {/* Siren Warning Card */}
        {statusLevel !== "safe" && (
          <Card
            className={`mb-6 relative overflow-hidden border-2 ${
              statusLevel === "critical" ? "border-state-error" : "border-state-warning"
            }`}
          >
            <div className="absolute top-2 left-2 w-4 h-4 border-l-2 border-t-2 border-state-error opacity-50" />
            <div className="absolute top-2 right-2 w-4 h-4 border-r-2 border-t-2 border-state-error opacity-50" />
            <div className="absolute bottom-2 left-2 w-4 h-4 border-l-2 border-b-2 border-state-error opacity-50" />
            <div className="absolute bottom-2 right-2 w-4 h-4 border-r-2 border-b-2 border-state-error opacity-50" />

            <div className="p-6 text-center">
              <div
                className={`text-6xl mb-4 animate-pulse ${
                  statusLevel === "critical" ? "animate-bounce" : ""
                }`}
                role="img"
                aria-label="Warning"
              >
                🚨
              </div>
              <h2
                className={`font-heading text-xl md:text-2xl mb-2 ${
                  statusLevel === "critical"
                    ? "text-state-error"
                    : "text-state-warning"
                }`}
                style={{
                  textShadow:
                    statusLevel === "critical"
                      ? "0 0 15px rgba(244, 67, 54, 0.8)"
                      : "0 0 15px rgba(255, 145, 0, 0.8)",
                }}
              >
                {statusLevel === "critical"
                  ? "CRITICAL: FAILURE LIMIT REACHED"
                  : "WARNING: APPROACHING LIMIT"}
              </h2>
              <p className="font-mono text-text-secondary text-sm">
                {statusLevel === "critical"
                  ? "You have reached the maximum allowed absences (6). Further absences may result in course failure."
                  : `You have ${totalAbsences} absences. You are approaching the 6-absence failure limit. Exercise caution.`}
              </p>
            </div>
          </Card>
        )}

        {/* Overall Summary */}
        <Card className="mb-6 hud-card relative overflow-hidden">
          <div className="absolute top-1 left-1 w-3 h-3 border-l-2 border-t-2 border-accent-primary opacity-30" />
          <div className="absolute top-1 right-1 w-3 h-3 border-r-2 border-t-2 border-accent-primary opacity-30" />
          <div className="absolute bottom-1 left-1 w-3 h-3 border-l-2 border-b-2 border-accent-primary opacity-30" />
          <div className="absolute bottom-1 right-1 w-3 h-3 border-r-2 border-b-2 border-accent-primary opacity-30" />

          <div className="p-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-body font-bold text-base text-text-primary">
                // ABSENCE SUMMARY
              </h3>
              <span
                className={`font-mono text-xs font-bold ${
                  statusLevel === "critical"
                    ? "text-state-error"
                    : statusLevel === "warning"
                    ? "text-state-warning"
                    : "text-state-success"
                }`}
              >
                {statusLevel.toUpperCase()}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-4 text-center">
              <div>
                <div
                  className={`font-mono text-3xl font-bold ${
                    statusLevel === "critical"
                      ? "text-state-error"
                      : statusLevel === "warning"
                      ? "text-state-warning"
                      : "text-state-success"
                  }`}
                  style={{
                    textShadow:
                      statusLevel === "critical"
                        ? "0 0 8px rgba(244, 67, 54, 0.6)"
                        : statusLevel === "warning"
                        ? "0 0 8px rgba(255, 145, 0, 0.6)"
                        : "0 0 8px rgba(195, 232, 141, 0.6)",
                  }}
                >
                  {totalAbsences}
                </div>
                <div className="font-mono text-xs text-text-secondary mt-1">
                  TOTAL
                </div>
              </div>
              <div>
                <div className="font-mono text-3xl font-bold text-text-primary">
                  {maxAbsences}
                </div>
                <div className="font-mono text-xs text-text-secondary mt-1">
                  LIMIT
                </div>
              </div>
              <div>
                <div
                  className={`font-mono text-3xl font-bold ${
                    skipsRemaining === 0 ? "text-state-error" : "text-state-success"
                  }`}
                  style={{
                    textShadow:
                      skipsRemaining === 0
                        ? "0 0 8px rgba(244, 67, 54, 0.6)"
                        : "0 0 8px rgba(195, 232, 141, 0.6)",
                  }}
                >
                  {skipsRemaining}
                </div>
                <div className="font-mono text-xs text-text-secondary mt-1">
                  SKIPS LEFT
                </div>
              </div>
            </div>
          </div>
        </Card>

        {/* Per-Course Progress Bars */}
        <Card className="hud-card relative overflow-hidden">
          <div className="absolute top-1 left-1 w-3 h-3 border-l-2 border-t-2 border-accent-primary opacity-30" />
          <div className="absolute top-1 right-1 w-3 h-3 border-r-2 border-t-2 border-accent-primary opacity-30" />
          <div className="absolute bottom-1 left-1 w-3 h-3 border-l-2 border-b-2 border-accent-primary opacity-30" />
          <div className="absolute bottom-1 right-1 w-3 h-3 border-r-2 border-b-2 border-accent-primary opacity-30" />

          <div className="p-4">
            <h3 className="font-body font-bold text-base text-text-primary mb-4">
              // PER-COURSE TRACKING
            </h3>

            {courseAbsences.length === 0 ? (
              <div className="text-center py-8">
                <div className="font-mono text-4xl text-text-secondary mb-2 opacity-50">✓</div>
                <p className="font-mono text-text-secondary text-sm">
                  NO ABSENCES DETECTED
                </p>
                <p className="font-mono text-text-secondary text-xs mt-1 opacity-70">
                  You have a clean record
                </p>
              </div>
            ) : (
              <div className="space-y-6">
                {courseAbsences.map((course, index) => {
                  const percentage = Math.min((course.absences / maxAbsences) * 100, 100);
                  const isCritical = course.absences >= maxAbsences;
                  const isWarning = course.absences >= 4;

                  return (
                    <div key={index} className="space-y-2">
                      {/* Course header */}
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-sm text-text-primary font-bold">
                            📚
                          </span>
                          <span className="font-mono text-sm text-text-primary truncate">
                            {course.courseName}
                          </span>
                        </div>
                        <div className="flex items-center gap-3">
                          <span
                            className={`font-mono text-xs ${
                              isCritical
                                ? "text-state-error"
                                : isWarning
                                ? "text-state-warning"
                                : "text-state-success"
                            }`}
                          >
                            {course.absences}/{maxAbsences}
                          </span>
                          <span
                            className={`font-mono text-xs ${
                              maxAbsences - course.absences <= 0
                                ? "text-state-error"
                                : "text-text-secondary"
                            }`}
                          >
                            {maxAbsences - course.absences} left
                          </span>
                        </div>
                      </div>

                      {/* Segmented progress bar */}
                      <div className="flex gap-0.5">
                        {Array.from({ length: maxAbsences }).map((_, i) => (
                          <div
                            key={i}
                            className={`h-4 flex-1 rounded-sm transition-all duration-500 ${
                              i < course.absences
                                ? isCritical
                                  ? "bg-state-error"
                                  : isWarning
                                  ? "bg-state-warning"
                                  : "bg-state-success"
                                : "bg-background-secondary border border-state-disabled/30"
                            }`}
                            style={
                              i < course.absences
                                ? {
                                    boxShadow:
                                      isCritical
                                        ? "0 0 6px rgba(244, 67, 54, 0.5)"
                                        : isWarning
                                        ? "0 0 6px rgba(255, 145, 0, 0.5)"
                                        : "0 0 6px rgba(195, 232, 141, 0.5)",
                                  }
                                : {}
                            }
                          />
                        ))}
                      </div>

                      {/* Status label */}
                      {course.absences >= 4 && (
                        <div
                          className={`text-center p-2 rounded border ${
                            isCritical
                              ? "bg-state-error/10 border-state-error/30"
                              : "bg-state-warning/10 border-state-warning/30"
                          }`}
                        >
                          <span
                            className={`font-mono text-xs ${
                              isCritical ? "text-state-error" : "text-state-warning"
                            }`}
                          >
                            {isCritical
                              ? "🚨 LIMIT REACHED"
                              : "⚠️ APPROACHING LIMIT"}
                          </span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* Policy footer */}
            <div className="mt-6 pt-4 border-t border-state-disabled/30">
              <div className="flex items-center justify-between">
                <span className="text-xs text-text-secondary font-mono">
                  UNIVERSITY POLICY:
                </span>
                <span className="text-xs text-accent-primary font-mono">
                  6 ABSENCES = AUTO FAIL
                </span>
              </div>
            </div>
          </div>
        </Card>

        {/* Back to Dashboard */}
        <div className="mt-6 text-center">
          <Link
            href="/dashboard"
            className="inline-block px-6 py-3 bg-background-secondary border border-accent-primary text-accent-primary font-mono text-sm hover:bg-accent-primary/10 hover:border-accent-primary/50 transition-all"
          >
            [RETURN TO COMMAND CENTER]
          </Link>
        </div>
      </div>
    </div>
  );
}