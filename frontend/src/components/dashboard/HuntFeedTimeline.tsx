"use client";

import React, { useMemo, useState } from "react";
import { Card } from "@/components/ui/Card";
import { ProcessedNotification, transformScrapedDataToNotifications } from "@/lib/data-processing";
import { useAllHistoryData } from "@/lib/hooks/useHistoryData";

interface HuntFeedTimelineProps {
  localData?: any;
  dashboardData?: any;
  isScanning?: boolean;
}

export default function HuntFeedTimeline({ localData, dashboardData, isScanning }: HuntFeedTimelineProps) {
  const { data: allHistoryData } = useAllHistoryData();
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [isExpanded, setIsExpanded] = useState(false);

  // Create comprehensive data object
  const comprehensiveData = useMemo(() => {
    if (allHistoryData) {
      return {
        quizzes: allHistoryData.quizzes || [],
        assignments: allHistoryData.assignments || [],
        courses: allHistoryData.courses || [],
        absences: allHistoryData.absences || [],
        grades: allHistoryData.grades || []
      };
    }
    return localData;
  }, [allHistoryData, localData]);

  const notifications = useMemo(() => {
    const dataToUse = dashboardData?.last_scrape ? null : comprehensiveData;
    return transformScrapedDataToNotifications(dataToUse, dashboardData);
  }, [comprehensiveData, dashboardData]);

  // Group notifications by date
  const groupedByDate = useMemo(() => {
    const groups: Record<string, ProcessedNotification[]> = {};
    
    notifications.forEach(notification => {
      // Extract date from notification (you may need to adjust based on your data structure)
      const date = notification.timestamp || new Date().toISOString().split('T')[0];
      const dateKey = new Date(date).toLocaleDateString('en-US', { 
        month: 'short', 
        day: 'numeric',
        year: 'numeric'
      });
      
      if (!groups[dateKey]) {
        groups[dateKey] = [];
      }
      groups[dateKey].push(notification);
    });
    
    return groups;
  }, [notifications]);

  const sortedDates = useMemo(() => {
    return Object.keys(groupedByDate).sort((a, b) => {
      return new Date(b).getTime() - new Date(a).getTime();
    });
  }, [groupedByDate]);

  const getIcon = (type: string) => {
    switch (type) {
      case 'assignment': return '📝';
      case 'grade': return '📊';
      case 'quiz': return '📋';
      case 'absence': return '⚠️';
      case 'course': return '📚';
      default: return '📌';
    }
  };

  const getStatusColor = (type: string) => {
    switch (type) {
      case 'assignment': return 'border-accent-primary bg-accent-primary/10';
      case 'grade': return 'border-state-success bg-state-success/10';
      case 'quiz': return 'border-state-warning bg-state-warning/10';
      case 'absence': return 'border-state-error bg-state-error/10';
      case 'course': return 'border-text-secondary bg-text-secondary/10';
      default: return 'border-accent-primary bg-accent-primary/10';
    }
  };

  return (
    <Card className={`relative overflow-hidden ${isScanning ? 'animate-pulse' : ''}`}>
      {/* Corner brackets */}
      <div className="absolute top-2 left-2 w-4 h-4 border-l-2 border-t-2 border-accent-primary opacity-30"></div>
      <div className="absolute top-2 right-2 w-4 h-4 border-r-2 border-t-2 border-accent-primary opacity-30"></div>
      <div className="absolute bottom-2 left-2 w-4 h-4 border-l-2 border-b-2 border-accent-primary opacity-30"></div>
      <div className="absolute bottom-2 right-2 w-4 h-4 border-r-2 border-b-2 border-accent-primary opacity-30"></div>
      
      <div className="p-4 md:p-6">
        {/* Expandable Header */}
        <div
          className="flex items-center justify-between mb-4 cursor-pointer hover:text-accent-primary transition-colors"
          onClick={() => setIsExpanded(!isExpanded)}
          role="button"
          aria-expanded={isExpanded}
          aria-label={isExpanded ? "Collapse hunt feed" : "Expand hunt feed"}
          tabIndex={0}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') setIsExpanded(!isExpanded); }}
        >
          <div className="flex items-center gap-2">
            <span className="text-xl" role="img" aria-label="Hunt">🔍</span>
            <h3
              className={`font-heading text-lg md:text-xl ${isExpanded ? 'text-accent-primary animate-flicker' : 'text-text-primary'}`}
              style={isExpanded ? { textShadow: '0 0 5px rgba(137, 221, 255, 0.6)' } : {}}
            >
              HUNT FEED
            </h3>
            <span className="font-mono text-xs text-accent-primary">
              ({notifications.length})
            </span>
          </div>
          <span className="font-mono text-lg text-accent-primary transition-transform duration-300">
            {isExpanded ? '▲' : '▼'}
          </span>
        </div>

        {/* Expanded timeline */}
        {isExpanded && (
          <div className="space-y-6 max-h-[600px] overflow-y-auto pr-2 scrollbar-thin scrollbar-thumb-accent-primary scrollbar-track-background-secondary">
            {sortedDates.length === 0 ? (
              <div className="flex items-center justify-center h-64">
                <div className="text-center">
                  <div className="font-mono text-4xl text-text-secondary mb-2 opacity-50">&gt;</div>
                  <p className="text-text-secondary text-sm font-mono">
                    NO HUNT ACTIVITY DETECTED
                  </p>
                </div>
              </div>
            ) : (
              sortedDates.slice(0, 10).map((date, dateIndex) => (
                <div key={date} className="relative">
                  {/* Timeline vertical line */}
                  {dateIndex < sortedDates.length - 1 && (
                    <div className="absolute left-6 top-12 bottom-0 w-0.5 bg-accent-primary/30"></div>
                  )}

                  {/* Date header */}
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-12 h-12 rounded-full border-2 border-accent-primary bg-background-primary flex items-center justify-center font-mono text-accent-primary font-bold z-10">
                      {new Date(date).getDate()}
                    </div>
                    <div>
                      <div className="font-mono text-sm text-accent-primary font-bold">
                        {date}
                      </div>
                      <div className="font-mono text-xs text-text-secondary">
                        {groupedByDate[date].length} {groupedByDate[date].length === 1 ? 'item' : 'items'} detected
                      </div>
                    </div>
                  </div>

                  {/* Items for this date */}
                  <div className="ml-16 space-y-3">
                    {groupedByDate[date].map((notification, index) => (
                      <div
                        key={`${notification.type}-${notification.title}-${index}`}
                        className={`p-3 rounded border-l-4 ${getStatusColor(notification.type)} transition-all duration-300 hover:translate-x-1`}
                      >
                        <div className="flex items-start gap-3">
                          <span className="text-2xl" role="img">
                            {getIcon(notification.type)}
                          </span>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <span className="font-mono text-xs font-bold text-accent-primary uppercase">
                                {notification.type}
                              </span>
                              {notification.priority && (
                                <span className={`font-mono text-xs px-2 py-0.5 rounded ${
                                  notification.priority === 'high' ? 'bg-state-error/20 text-state-error' :
                                  notification.priority === 'medium' ? 'bg-state-warning/20 text-state-warning' :
                                  'bg-state-success/20 text-state-success'
                                }`}>
                                  {notification.priority}
                                </span>
                              )}
                            </div>
                            <h4 className="font-mono text-sm text-text-primary font-bold mb-1">
                              {notification.title}
                            </h4>
                            {notification.course && (
                              <p className="font-mono text-xs text-text-secondary">
                                📚 {notification.course}
                              </p>
                            )}
                            {notification.details && (
                              <p className="font-mono text-xs text-accent-primary mt-1">
                                {notification.details}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* Status footer — only when expanded */}
        {isExpanded && (
          <div className="mt-6 pt-4 border-t border-state-disabled/30">
            <div className="flex items-center justify-between">
              <span className="text-xs text-text-secondary font-mono">
                TIMELINE_STATUS:
              </span>
              <span className="text-xs text-state-success font-mono animate-pulse">
                TRACKING
              </span>
            </div>
          </div>
        )}
      </div>
    </Card>
  );
}
