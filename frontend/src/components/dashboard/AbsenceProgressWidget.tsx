"use client";

import React, { useMemo } from "react";
import { Card } from "@/components/ui/Card";
import Link from "next/link";
import { ABSENCE_LIMIT as maxAbsences, getAbsenceRisk, type CourseAbsence } from "@/lib/absence-risk";
import { useAllHistoryData } from "@/lib/hooks/useHistoryData";

interface AbsenceProgressWidgetProps {
  absences?: CourseAbsence[];
  isScanning?: boolean;
}

export default function AbsenceProgressWidget({ absences = [], isScanning }: AbsenceProgressWidgetProps) {
  const { data: allHistoryData } = useAllHistoryData();

  const allAbsences = useMemo(() => {
    if (allHistoryData && allHistoryData.absences) {
      return allHistoryData.absences;
    }
    return absences || [];
  }, [allHistoryData, absences]);

  // Calculate total absences and percentage
  const { maxPerCourseAbsences, skipsRemaining } = useMemo(() => getAbsenceRisk(allAbsences), [allAbsences]);
  const absencePercentage = Math.min((maxPerCourseAbsences / maxAbsences) * 100, 100);

  // Determine status color based on absence count
  const getStatusColor = () => {
    if (maxPerCourseAbsences >= maxAbsences) return 'text-state-error';
    if (maxPerCourseAbsences >= 4) return 'text-state-warning';
    return 'text-state-success';
  };

  const getStatusLabel = () => {
    if (maxPerCourseAbsences >= maxAbsences) return 'CRITICAL';
    if (maxPerCourseAbsences >= 4) return 'WARNING';
    return 'SAFE';
  };

  // Calculate stroke dasharray for circular progress
  const radius = 45;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (absencePercentage / 100) * circumference;

  return (
    <Link href="/absence" className="block h-full">
      <Card className={`hud-card relative overflow-hidden h-full transition-all duration-300 hover:border-accent-primary/50 ${isScanning ? 'animate-pulse' : ''}`}>
        {/* Corner brackets */}
        <div className="absolute top-1 left-1 w-3 h-3 border-l-2 border-t-2 border-accent-primary opacity-30 transition-all duration-300"></div>
        <div className="absolute top-1 right-1 w-3 h-3 border-r-2 border-t-2 border-accent-primary opacity-30 transition-all duration-300"></div>
        <div className="absolute bottom-1 left-1 w-3 h-3 border-l-2 border-b-2 border-accent-primary opacity-30 transition-all duration-300"></div>
        <div className="absolute bottom-1 right-1 w-3 h-3 border-r-2 border-b-2 border-accent-primary opacity-30 transition-all duration-300"></div>
        
        <div className="p-4 h-full flex flex-col">
          {/* Header */}
          <div className="flex items-center gap-2 mb-4">
            <span className="text-2xl" role="img" aria-label="Warning">
              ⚠️
            </span>
            <h3 className="font-body font-bold text-base text-text-primary">
              {"// ABSENCE TRACKER"}
            </h3>
          </div>

          {/* Circular Progress Chart */}
          <div className="flex-1 flex items-center justify-center">
            <div className="relative w-32 h-32">
              {/* Background circle */}
              <svg className="transform -rotate-90 w-32 h-32">
                <circle
                  cx="64"
                  cy="64"
                  r={radius}
                  stroke="currentColor"
                  strokeWidth="8"
                  fill="none"
                  className="text-background-secondary"
                />
                {/* Progress circle */}
                <circle
                  cx="64"
                  cy="64"
                  r={radius}
                  stroke="currentColor"
                  strokeWidth="8"
                  fill="none"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  className={`transition-all duration-1000 ${
                    maxPerCourseAbsences >= maxAbsences ? 'text-state-error' :
                    maxPerCourseAbsences >= 4 ? 'text-state-warning' :
                    'text-state-success'
                  }`}
                  style={{
                    filter: `drop-shadow(0 0 8px ${
                      maxPerCourseAbsences >= maxAbsences ? 'rgba(244, 67, 54, 0.6)' :
                      maxPerCourseAbsences >= 4 ? 'rgba(255, 145, 0, 0.6)' :
                      'rgba(195, 232, 141, 0.6)'
                    })`
                  }}
                />
              </svg>
              
              {/* Center text */}
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span 
                  className={`font-mono text-3xl font-bold ${getStatusColor()}`}
                  style={{
                    textShadow: `0 0 8px ${
                      maxPerCourseAbsences >= maxAbsences ? 'rgba(244, 67, 54, 0.6)' :
                      maxPerCourseAbsences >= 4 ? 'rgba(255, 145, 0, 0.6)' :
                      'rgba(195, 232, 141, 0.6)'
                    }`
                  }}
                >
                  {maxPerCourseAbsences}
                </span>
                <span className="font-mono text-xs text-text-secondary">
                  / {maxAbsences}
                </span>
              </div>
            </div>
          </div>

          {/* Status Info */}
          <div className="mt-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs text-text-secondary">
                STATUS:
              </span>
              <span className={`font-mono text-xs font-bold ${getStatusColor()}`}>
                {getStatusLabel()}
              </span>
            </div>
            
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs text-text-secondary">
                SKIPS REMAINING:
              </span>
              <span className={`font-mono text-sm font-bold ${getStatusColor()}`}>
                {skipsRemaining}
              </span>
            </div>

            {/* Warning message */}
            <p className="text-xs text-text-secondary">Highest course count · {allAbsences.length} recorded total</p>
            {maxPerCourseAbsences >= 4 && (
              <div className="mt-3 p-2 bg-state-error/10 border border-state-error/30 rounded">
                <p className="font-mono text-xs text-state-error text-center">
                  {maxPerCourseAbsences >= maxAbsences
                    ? '🚨 FAILURE LIMIT REACHED' 
                    : '⚠️ APPROACHING LIMIT'}
                </p>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="mt-4 pt-3 border-t border-state-disabled/30">
            <div className="flex items-center justify-between">
              <span className="text-xs text-text-secondary font-mono">
                TACTICAL DEPRIVATION
              </span>
              <span className="text-xs text-accent-primary hover:text-text-heading transition-colors font-mono cursor-pointer">
                [DETAILS]
              </span>
            </div>
          </div>

          {/* Priority indicator */}
          {maxPerCourseAbsences >= 4 && (
            <div className="absolute top-2 right-8">
              <div
                className={`w-2 h-2 rounded-full ${
                  maxPerCourseAbsences >= maxAbsences ? 'bg-state-error animate-glow' : 'bg-state-warning'
                } animate-pulse`}
                style={{
                  boxShadow: `0 0 6px ${
                    maxPerCourseAbsences >= maxAbsences ? 'rgba(244, 67, 54, 0.6)' : 'rgba(255, 145, 0, 0.6)'
                  }`
                }}
              />
            </div>
          )}
        </div>
      </Card>
    </Link>
  );
}
