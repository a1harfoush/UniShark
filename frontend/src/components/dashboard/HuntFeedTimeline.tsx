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

function getStatusColor(type: string) {
  switch (type) {
    case "assignment": return { border: "border-accent-primary", bg: "bg-accent-primary/10", text: "text-accent-primary" };
    case "grade": return { border: "border-state-success", bg: "bg-state-success/10", text: "text-state-success" };
    case "quiz": return { border: "border-state-warning", bg: "bg-state-warning/10", text: "text-state-warning" };
    case "absence": return { border: "border-state-error", bg: "bg-state-error/10", text: "text-state-error" };
    case "course": return { border: "border-text-secondary", bg: "bg-text-secondary/10", text: "text-text-secondary" };
    default: return { border: "border-accent-primary", bg: "bg-accent-primary/10", text: "text-accent-primary" };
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
    return transformScrapedDataToNotifications(comprehensiveData, dashboardData);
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
    <Card className={`relative overflow-hidden flex flex-col h-full ${isScanning ? "animate-pulse" : ""}`}>
      {/* Corner brackets */}
      <div className="absolute top-2 left-2 w-4 h-4 border-l-2 border-t-2 border-accent-primary opacity-30" />
      <div className="absolute top-2 right-2 w-4 h-4 border-r-2 border-t-2 border-accent-primary opacity-30" />
      <div className="absolute bottom-2 left-2 w-4 h-4 border-l-2 border-b-2 border-accent-primary opacity-30" />
      <div className="absolute bottom-2 right-2 w-4 h-4 border-r-2 border-b-2 border-accent-primary opacity-30" />

      {/* Header */}
      <div className="p-3 md:p-4 pb-0 flex-shrink-0">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-base" aria-hidden="true">🔍</span>
            <h3
              className="font-heading text-sm md:text-base text-accent-primary animate-flicker"
              style={{ textShadow: "0 0 5px rgba(137, 221, 255, 0.6)" }}
            >
              HUNT FEED
            </h3>
            <span className="font-mono text-[10px] text-accent-primary">
              ({notifications.length})
            </span>
          </div>
        </div>
      </div>

      {/* Vertical Timeline — scrollable body */}
      <div
        className="flex-1 overflow-y-auto px-3 md:px-4 py-3 min-h-0 scrollbar-thin scrollbar-thumb-accent-primary scrollbar-track-background-secondary"
        style={{ maxHeight: "calc(100vh - 220px)", overflowY: "auto" }}
      >
        {sortedDates.length === 0 ? (
          <div className="flex items-center justify-center h-40">
            <div className="text-center">
              <div className="font-mono text-4xl text-text-secondary mb-2 opacity-50">&gt;</div>
              <p className="font-mono text-text-secondary text-sm">
                NO HUNT ACTIVITY DETECTED
              </p>
            </div>
          </div>
        ) : (
          <div className="relative">
            {/* Vertical timeline line — runs full height */}
            <div
              className="absolute left-[2.25rem] top-0 bottom-0 w-px bg-accent-primary/30"
              aria-hidden="true"
            />

            {sortedDates.slice(0, 8).map((date, dateIndex) => {
              const isFirst = dateIndex === 0;
              const items = groupedByDate[date];

              return (
                <div key={date} className="relative flex gap-3 mb-6 last:mb-0">
                  {/* Left: Date circle on the line */}
                  <div className="flex-shrink-0 w-10 flex items-start justify-center pt-1">
                    <div
                      className={`
                        w-10 h-10 rounded-full border-2 flex flex-col items-center justify-center
                        font-mono text-xs font-bold z-10
                        ${isFirst
                          ? "border-accent-primary bg-background-primary text-accent-primary shadow-glow"
                          : "border-state-disabled/50 bg-background-secondary text-text-secondary"}
                      `}
                      style={isFirst ? { boxShadow: "0 0 8px rgba(137, 221, 255, 0.5)" } : {}}
                    >
                      <span className="leading-none">{new Date(date).getDate()}</span>
                      <span className="text-[9px] leading-none mt-0.5 opacity-70">
                        {new Date(date).toLocaleDateString("en-US", { month: "short" })}
                      </span>
                    </div>
                  </div>

                  {/* Right: Date label + items */}
                  <div className="flex-1 min-w-0 pt-1">
                    {/* Date header */}
                    <div className="mb-2">
                      <div className="font-mono text-xs text-accent-primary font-bold">
                        {date}
                      </div>
                      <div className="font-mono text-xs text-text-secondary">
                        {items.length} {items.length === 1 ? "item" : "items"} detected
                      </div>
                    </div>

                    {/* Items */}
                    <div className="space-y-2">
                      {items.map((notification, index) => {
                        const colors = getStatusColor(notification.type);
                        return (
                          <div
                            key={`${notification.type}-${notification.title}-${index}`}
                            className={`
                              flex items-start gap-2 p-2 rounded
                              border-l-2 ${colors.border} ${colors.bg}
                              transition-all duration-200
                              hover:translate-x-1
                            `}
                          >
                            <span className="text-lg flex-shrink-0 mt-[-2px]">
                              {getIcon(notification.type)}
                            </span>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 mb-0.5">
                                <span className={`font-mono text-[10px] font-bold uppercase ${colors.text}`}>
                                  {notification.type}
                                </span>
                                {notification.priority && (
                                  <span className={`font-mono text-[10px] px-1.5 py-0.5 rounded ${
                                    notification.priority === "high"
                                      ? "bg-state-error/20 text-state-error"
                                      : notification.priority === "medium"
                                      ? "bg-state-warning/20 text-state-warning"
                                      : "bg-state-success/20 text-state-success"
                                  }`}>
                                    {notification.priority}
                                  </span>
                                )}
                              </div>
                              <p className="font-mono text-xs text-text-primary font-bold truncate leading-tight">
                                {notification.title}
                              </p>
                              {notification.course && (
                                <p className="font-mono text-xs text-text-secondary truncate mt-0.5">
                                  📚 {notification.course}
                                </p>
                              )}
                              {notification.details && (
                                <p className={`font-mono text-xs mt-0.5 ${colors.text} truncate`}>
                                  {notification.details}
                                </p>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="p-3 md:p-4 pt-0 flex-shrink-0">
        <div className="pt-2 border-t border-state-disabled/30 flex items-center justify-between">
          <span className="font-mono text-xs text-text-secondary">TIMELINE_STATUS:</span>
          <span className="font-mono text-xs text-state-success animate-pulse">TRACKING</span>
        </div>
      </div>
    </Card>
  );
}