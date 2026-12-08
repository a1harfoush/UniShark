"use client";

import React, { useMemo } from "react";
import { Card } from "@/components/ui/Card";
import Link from "next/link";
import { filterUpcomingTargets } from "@/lib/data-processing";
import { useAllHistoryData } from "@/lib/hooks/useHistoryData";

interface TacticalScheduleWidgetProps {
  localData?: any;
  dashboardData?: any;
  isScanning?: boolean;
}

export default function TacticalScheduleWidget({ localData, dashboardData, isScanning }: TacticalScheduleWidgetProps) {
  const { data: allHistoryData } = useAllHistoryData();

  const comprehensiveData = useMemo(() => {
    if (allHistoryData) {
      return {
        quizzes: allHistoryData.quizzes || [],
        assignments: allHistoryData.assignments || [],
        courses: allHistoryData.courses || [],
        absences: allHistoryData.absences || []
      };
    }
    return localData;
  }, [allHistoryData, localData]);

  // Get next 7 days targets
  const upcomingTargets = useMemo(() => {
    const dataToUse = dashboardData?.last_scrape ? null : comprehensiveData;
    return filterUpcomingTargets(dataToUse, dashboardData, 7);
  }, [comprehensiveData, dashboardData]);

  const today = new Date();
  const todayStr = today.toLocaleDateString('en-US', { 
    weekday: 'short', 
    month: 'short', 
    day: 'numeric' 
  });

  // Count deadlines (items due within 7 days)
  const deadlineCount = upcomingTargets.length;

  const getUrgencyColor = (dueValue?: string) => {
    if (!dueValue) return 'text-text-secondary';
    const now = new Date();
    const deadline = new Date(dueValue);
    if (Number.isNaN(deadline.getTime())) return 'text-text-secondary';
    const diffMs = deadline.getTime() - now.getTime();
    const oneDayMs = 24 * 60 * 60 * 1000;
    if (diffMs <= oneDayMs) return 'text-state-error';
    if (diffMs <= 2 * oneDayMs) return 'text-state-warning';
    return 'text-state-success';
  };

  return (
    <Link href="/calendar" className="block h-full">
      <Card className={`hud-card relative overflow-hidden h-full transition-all duration-300 hover:border-accent-primary/50 ${isScanning ? 'animate-pulse' : ''}`}>
        {/* Corner brackets */}
        <div className="absolute top-1 left-1 w-3 h-3 border-l-2 border-t-2 border-accent-primary opacity-30 transition-all duration-300"></div>
        <div className="absolute top-1 right-1 w-3 h-3 border-r-2 border-t-2 border-accent-primary opacity-30 transition-all duration-300"></div>
        <div className="absolute bottom-1 left-1 w-3 h-3 border-l-2 border-b-2 border-accent-primary opacity-30 transition-all duration-300"></div>
        <div className="absolute bottom-1 right-1 w-3 h-3 border-r-2 border-b-2 border-accent-primary opacity-30 transition-all duration-300"></div>
        
        <div className="p-4 h-full flex flex-col justify-between">
          <div>
            {/* Icon and Title */}
            <div className="flex items-center gap-2 mb-3">
              <span className="text-2xl" role="img" aria-label="Calendar">
                📅
              </span>
              <h3 className="font-body font-bold text-base text-text-primary">
                {"// TACTICAL SCHEDULE"}
              </h3>
            </div>
            
            {/* Today's Date */}
            <div className="mb-4">
              <div className="font-mono text-xs text-text-secondary mb-1">
                TODAY:
              </div>
              <div className="font-mono text-lg text-accent-primary font-bold">
                {todayStr}
              </div>
            </div>

            {/* Focus Count */}
            <div className="flex items-baseline gap-2">
              <span className="font-mono text-xs text-text-secondary">
                FOCUS:
              </span>
              <span 
                className={`font-mono text-3xl font-bold ${
                  deadlineCount > 0 ? 'text-state-error' : 'text-state-success'
                }`}
                style={{ 
                  textShadow: deadlineCount > 0 
                    ? '0 0 8px rgba(244, 67, 54, 0.4)' 
                    : '0 0 8px rgba(195, 232, 141, 0.4)'
                }}
              >
                {deadlineCount}
              </span>
              <span className="font-mono text-sm text-text-secondary">
                {deadlineCount === 1 ? 'Deadline' : 'Deadlines'}
              </span>
            </div>

            {/* Compact task list */}
            {upcomingTargets.length > 0 && (
              <div className="mt-3 pt-3 border-t border-state-disabled/30 space-y-2">
                {upcomingTargets.slice(0, 3).map((target, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <span className={`font-mono text-xs font-bold ${getUrgencyColor(target.dueAt ?? target.dueDate)}`}>
                      {target.type === 'quiz' ? 'Q' : 'A'}
                    </span>
                    <span className="font-mono text-xs text-text-primary truncate flex-1">
                      {target.name}
                    </span>
                    <span className={`font-mono text-xs ${getUrgencyColor(target.dueAt ?? target.dueDate)}`}>
                      {target.timeRemaining}
                    </span>
                  </div>
                ))}
                {upcomingTargets.length > 3 && (
                  <span className="font-mono text-xs text-accent-primary hover:text-text-heading block mt-1">
                    +{upcomingTargets.length - 3} more → [VIEW_CALENDAR]
                  </span>
                )}
              </div>
            )}
          </div>
          
          {/* Footer */}
          <div className="flex items-center justify-between mt-4 pt-3 border-t border-state-disabled/30">
            <span className="text-xs text-text-secondary font-mono">
              NEXT 7 DAYS
            </span>
            <span className="text-xs text-accent-primary hover:text-text-heading transition-colors font-mono cursor-pointer">
              [VIEW_CALENDAR]
            </span>
          </div>
          
          {/* Priority indicator */}
          {deadlineCount > 0 && (
            <div className="absolute top-2 right-8">
              <div 
                className="w-2 h-2 rounded-full bg-state-error animate-glow animate-pulse"
                style={{ 
                  boxShadow: '0 0 6px rgba(244, 67, 54, 0.4)'
                }}
              />
            </div>
          )}
        </div>
      </Card>
    </Link>
  );
}
