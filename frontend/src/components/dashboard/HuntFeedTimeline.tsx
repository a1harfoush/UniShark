"use client";

import React, { useMemo } from "react";
import { Card } from "@/components/ui/Card";
import { ProcessedNotification, transformScrapedDataToNotifications } from "@/lib/data-processing";
import { useAllHistoryData } from "@/lib/hooks/useHistoryData";

interface HuntFeedTimelineProps {
  localData?: any;
  dashboardData?: any;
  isScanning?: boolean;
}

// Inline helper — avoids importing unused state
function getStatusColor(type: string) {
  switch (type) {
    case "assignment": return "border-accent-primary bg-accent-primary/10";
    case "grade": return "border-state-success bg-state-success/10";
    case "quiz": return "border-state-warning bg-state-warning/10";
    case "absence": return "border-state-error bg-state-error/10";
    case "course": return "border-text-secondary bg-text-secondary/10";
    default: return "border-accent-primary bg-accent-primary/10";
  }
}

function getIcon(type: string) {
  switch (type) {
    case "assignment": return "📝";
    case "grade": return "📊";
    case "quiz": return "📋";
    case "absence": return "⚠️";
    case "course": return "📚";
    default: return "📌";
  }
}

export default function HuntFeedTimeline({ localData, dashboardData, isScanning }: HuntFeedTimelineProps) {
  const { data: allHistoryData } = useAllHistoryData();

  const comprehensiveData = useMemo(() => {
    if (allHistoryData) {
      return {
        quizzes: allHistoryData.quizzes || [],
        assignments: allHistoryData.assignments || [],
        courses: allHistoryData.courses || [],
        absences: allHistoryData.absences || [],
        grades: allHistoryData.grades || [],
      };
    }
    return localData;
  }, [allHistoryData, localData]);

  const notifications = useMemo(() => {
    const dataToUse = dashboardData?.last_scrape ? null : comprehensiveData;
    return transformScrapedDataToNotifications(dataToUse, dashboardData);
  }, [comprehensiveData, dashboardData]);

  const groupedByDate = useMemo(() => {
    const groups: Record<string, ProcessedNotification[]> = {};
    notifications.forEach((notification) => {
      const date = notification.timestamp || new Date().toISOString().split("T")[0];
      const dateKey = new Date(date).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      });
      if (!groups[dateKey]) groups[dateKey] = [];
      groups[dateKey].push(notification);
    });
    return groups;
  }, [notifications]);

  const sortedDates = useMemo(() => {
    return Object.keys(groupedByDate).sort((a, b) => {
      return new Date(b).getTime() - new Date(a).getTime();
    });
  }, [groupedByDate]);

  return (
    <Card className={`relative overflow-hidden h-full ${isScanning ? "animate-pulse" : ""}`}>
      {/* Corner brackets */}
      <div className="absolute top-2 left-2 w-4 h-4 border-l-2 border-t-2 border-accent-primary opacity-30" />
      <div className="absolute top-2 right-2 w-4 h-4 border-r-2 border-t-2 border-accent-primary opacity-30" />
      <div className="absolute bottom-2 left-2 w-4 h-4 border-l-2 border-b-2 border-accent-primary opacity-30" />
      <div className="absolute bottom-2 right-2 w-4 h-4 border-r-2 border-b-2 border-accent-primary opacity-30" />

      <div className="p-4 md:p-6 flex flex-col h-full">
        {/* Header — always visible, no collapse */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <span className="text-xl" role="img" aria-label="Hunt">🔍</span>
            <h3
              className="font-heading text-lg md:text-xl text-accent-primary animate-flicker"
              style={{ textShadow: "0 0 5px rgba(137, 221, 255, 0.6)" }}
            >
              HUNT FEED
            </h3>
            <span className="font-mono text-xs text-accent-primary">
              ({notifications.length})
            </span>
          </div>
        </div>

        {/* Full timeline — always expanded */}
        <div className="flex-1 overflow-y-auto space-y-4 pr-1 max-h-[400px] scrollbar-thin scrollbar-thumb-accent-primary scrollbar-track-background-secondary">
          {sortedDates.length === 0 ? (
            <div className="flex items-center justify-center h-32">
              <div className="text-center">
                <div className="font-mono text-3xl text-text-secondary mb-2 opacity-50">&gt;</div>
                <p className="font-mono text-text-secondary text-sm">
                  NO HUNT ACTIVITY DETECTED
                </p>
              </div>
            </div>
          ) : (
            sortedDates.slice(0, 5).map((date) => (
              <div key={date} className="space-y-2">
                {/* Date header */}
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full border border-accent-primary flex items-center justify-center font-mono text-xs text-accent-primary">
                    {new Date(date).getDate()}
                  </div>
                  <div>
                    <div className="font-mono text-xs text-accent-primary font-bold">
                      {date}
                    </div>
                    <div className="font-mono text-xs text-text-secondary">
                      {groupedByDate[date].length} items
                    </div>
                  </div>
                </div>

                {/* Items */}
                {groupedByDate[date].map((notification, index) => (
                  <div
                    key={`${notification.type}-${notification.title}-${index}`}
                    className={`ml-10 p-2 rounded border-l-2 ${getStatusColor(notification.type)}`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-lg">{getIcon(notification.type)}</span>
                      <div className="flex-1 min-w-0">
                        <p className="font-mono text-xs text-text-primary font-bold truncate">
                          {notification.title}
                        </p>
                        {notification.course && (
                          <p className="font-mono text-xs text-text-secondary truncate">
                            📚 {notification.course}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="mt-4 pt-3 border-t border-state-disabled/30">
          <div className="flex items-center justify-between">
            <span className="font-mono text-xs text-text-secondary">TIMELINE_STATUS:</span>
            <span className="font-mono text-xs text-state-success animate-pulse">TRACKING</span>
          </div>
        </div>
      </div>
    </Card>
  );
}