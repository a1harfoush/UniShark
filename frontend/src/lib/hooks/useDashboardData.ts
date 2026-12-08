// /frontend/src/lib/hooks/useDashboardData.ts
import { useAuth } from "@clerk/nextjs";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { useDashboard } from "../context/DashboardContext";
import { useState, useEffect, useRef, useCallback } from "react";

// Types to match the backend Pydantic models
interface DashboardStats {
    tasks_today: number;
    tasks_this_week: number;
    tasks_later: number;
    new_absences: number;
    recent_grades: number;
    total_scrapes: number;
    successful_scrapes: number;
}

interface Grade {
    name: string;
    course: string;
    grade: string;
}

interface CourseRegistrationInfo {
    name: string;
    group: string;
    hours: string;
    fees: string;
}

interface DashboardData {
    is_onboarded: boolean;
    stats: DashboardStats;
    last_scrape?: any;
    recent_grades_list: Grade[];
    course_registration?: {
        available_courses: CourseRegistrationInfo[];
        registration_end_date: string;
    };
}

// Progress checkpoints with shark hunting themed messages (150 seconds total)
const progressCheckpoints = [
    { time: 0, percentage: 0, message: "Shark awakening from depths" },
    { time: 5, percentage: 5, message: "Sharpening hunting instincts" },
    { time: 10, percentage: 10, message: "Activating predator senses" },
    { time: 15, percentage: 15, message: "Diving into target waters" },
    { time: 25, percentage: 25, message: "Circling prey territory" },
    { time: 35, percentage: 35, message: "Stalking through digital currents" },
    { time: 50, percentage: 50, message: "Hunting quiz prey in deep waters" },
    { time: 70, percentage: 60, message: "Devouring quiz intelligence" },
    { time: 90, percentage: 70, message: "Tracking assignment scent trails" },
    { time: 110, percentage: 80, message: "Prowling absence hunting grounds" },
    { time: 130, percentage: 90, message: "Feeding on collected data" },
    { time: 145, percentage: 95, message: "Shark returning to command center" },
    { time: 150, percentage: 100, message: "Hunt successful - prey captured" }
];

export function useDashboardData() {
    const queryClient = useQueryClient();
    const { getToken, userId } = useAuth();
    const { setScanProgress } = useDashboard();
    const [activeTaskId, setActiveTaskId] = useState<string | null>(null);
    const [scanLogs, setScanLogs] = useState<string[]>([]);
    const lastLogRef = useRef<string>('');

    // Progress simulation state
    const simulatedProgress = useRef(0);
    const completedTask = useRef<string | null>(null);
    const dismissTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const progressIntervalRef = useRef<NodeJS.Timeout | null>(null);
    const startTimeRef = useRef<number | null>(null);


    // Create a stable callback for updating scan progress
    const updateScanProgress = useCallback((progress: { message: string; percentage: number }) => {
        simulatedProgress.current = progress.percentage;
        if (setScanProgress) {
            setScanProgress(progress);
        }
    }, [setScanProgress]);

    // Start progress simulation
    const startProgressSimulation = useCallback(() => {
        if (progressIntervalRef.current) clearInterval(progressIntervalRef.current);
        startTimeRef.current = Date.now();
        
        updateScanProgress({
            message: "Shark awakening from depths",
            percentage: 0
        });

        progressIntervalRef.current = setInterval(() => {
            if (!startTimeRef.current) return;
            
            const elapsed = (Date.now() - startTimeRef.current) / 1000; // seconds
            
            // Handle extended hunt (beyond 150 seconds)
            if (elapsed > 150) {
                // Shark continues prowling - holding pattern messages
                const extendedMessages = [
                    "Shark prowling deeper waters...",
                    "Hunting in uncharted territories...", 
                    "Tracking elusive digital prey...",
                    "Shark persistence mode activated...",
                    "Deep sea hunting continues...",
                    "Shark refuses to give up the hunt..."
                ];
                
                // Cycle through extended messages every 10 seconds
                const messageIndex = Math.floor((elapsed - 150) / 10) % extendedMessages.length;
                const extendedMessage = extendedMessages[messageIndex];
                
                // Keep progress at 95% during extended hunt
                
                updateScanProgress({
                    message: extendedMessage,
                    percentage: 95
                });
                return;
            }
            
            // Normal progress (0-150 seconds)
            // Find the current checkpoint
            let currentCheckpoint = progressCheckpoints[0];
            for (const checkpoint of progressCheckpoints) {
                if (elapsed >= checkpoint.time) {
                    currentCheckpoint = checkpoint;
                } else {
                    break;
                }
            }
            
            // Interpolate between checkpoints for smooth progress
            const nextCheckpointIndex = progressCheckpoints.findIndex(cp => cp.time > elapsed);
            if (nextCheckpointIndex > 0) {
                const prevCheckpoint = progressCheckpoints[nextCheckpointIndex - 1];
                const nextCheckpoint = progressCheckpoints[nextCheckpointIndex];
                
                const timeDiff = nextCheckpoint.time - prevCheckpoint.time;
                const progressDiff = nextCheckpoint.percentage - prevCheckpoint.percentage;
                const timeIntoSegment = elapsed - prevCheckpoint.time;
                
                const interpolatedProgress = prevCheckpoint.percentage + 
                    (progressDiff * (timeIntoSegment / timeDiff));
                
                
                updateScanProgress({
                    message: prevCheckpoint.message,
                    percentage: Math.min(interpolatedProgress, 95)
                });
            } else {
                // Use the current checkpoint
                
                updateScanProgress({
                    message: currentCheckpoint.message,
                    percentage: Math.min(currentCheckpoint.percentage, 95)
                });
            }
        }, 1000); // Update every second
    }, [updateScanProgress]);

    // Complete progress simulation (jump to 100%)
    const completeProgressSimulation = useCallback((success: boolean = true) => {
        if (progressIntervalRef.current) {
            clearInterval(progressIntervalRef.current);
            progressIntervalRef.current = null;
        }
        
        const finalMessage = success ? "Hunt successful - prey captured" : "Shark retreated - hunt failed";
        const finalPercentage = success ? 100 : 0;
        
        
        updateScanProgress({
            message: finalMessage,
            percentage: finalPercentage
        });
    }, [updateScanProgress]);

    // Cleanup interval on unmount
    useEffect(() => {
        return () => {
            if (dismissTimer.current) clearTimeout(dismissTimer.current);
            if (progressIntervalRef.current) {
                clearInterval(progressIntervalRef.current);
            }
        };
    }, []);

    const { data, isLoading, isError, error } = useQuery<DashboardData>({
        queryKey: ["dashboardData", userId],
        queryFn: async () => {
            if (!userId) throw new Error("User not authenticated");
            const token = await getToken();
            const userTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
            const response = await fetch(`/api/dashboard?user_timezone=${encodeURIComponent(userTimezone)}`, {
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            });
            if (!response.ok) {
                const errorText = await response.text();
                throw new Error(`Failed to fetch dashboard data: ${errorText}`);
            }
            const result = await response.json();
            if (!result || typeof result.is_onboarded !== "boolean" || !result.stats) {
                throw new Error("Invalid dashboard response");
            }
            return result;

        },
        enabled: !!userId,
    });

    const startTracking = useCallback((taskId: string) => {
        if (dismissTimer.current) clearTimeout(dismissTimer.current);
        completedTask.current = null;
        lastLogRef.current = "";
        setActiveTaskId(taskId);
        setScanLogs(["> Hunt queued..."]);
        startProgressSimulation();
    }, [startProgressSimulation]);

    // The mutation to START the scan
    const { mutate: runManualScan } = useMutation({
        mutationFn: async () => {
            const token = await getToken();
            const response = await fetch("/api/scrape/run-manual", {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            });
            if (!response.ok) {
                throw new Error(`Failed to start manual scan: ${await response.text()}`);
            }
            return response.json();
        },
        onSuccess: (data) => {
            if (data.task_id) startTracking(data.task_id);
            else toast.success("Hunt queued.");
        },
        onError: (error) => {
            toast.error(`Error: ${error.message}`);
        }
    });

    // The query to POLL for status
    const { data: taskStatus, isError: taskStatusError } = useQuery({
        queryKey: ['taskStatus', userId, activeTaskId],
        queryFn: async () => {
            if (!activeTaskId) return null;
            const token = await getToken();
            const response = await fetch(`/api/scrape/task-status/${encodeURIComponent(activeTaskId)}`, {
                headers: { Authorization: `Bearer ${token}` },
            });
            if (!response.ok) {
                throw new Error(`Failed to fetch task status: ${response.status}`);
            }
            return response.json();
        },
        enabled: !!activeTaskId && !!userId,
        refetchInterval: (query) => {
            const status = query.state.data?.status;
            return query.state.status === "error" || ["SUCCESS", "FAILURE", "UNKNOWN"].includes(status) ? false : 2000;
        },
    });

    // An effect to process the poll results - show real-time backend status
    useEffect(() => {
        if (activeTaskId && completedTask.current !== activeTaskId && (taskStatus || taskStatusError)) {
            const info = taskStatus?.info?.status;
            const backendPercentage = taskStatus?.info?.percentage;
            
            // Update scan logs using ref to prevent duplicates (only for actual backend messages)
            if (info && lastLogRef.current !== `> ${info}`) {
                lastLogRef.current = `> ${info}`;
                setScanLogs(prev => [...prev, `> ${info}`]);
                
                // When we get a real backend status, update the progress display immediately
                // Use backend percentage if available, otherwise use simulated progress
                if (backendPercentage !== undefined && backendPercentage !== null) {
                    updateScanProgress({
                        message: info,
                        percentage: backendPercentage
                    });
                } else {
                    // Just update the message, keep simulated percentage
                    updateScanProgress({
                        message: info,
                        percentage: simulatedProgress.current
                    });
                }
            }

            const status = taskStatusError ? "UNKNOWN" : taskStatus?.status;
            if (!["SUCCESS", "FAILURE", "UNKNOWN"].includes(status)) return;

            completedTask.current = activeTaskId;
            const outcomeStatus = typeof taskStatus?.result === "object" && taskStatus?.result !== null
                ? String((taskStatus.result as Record<string, unknown>).status ?? "").toUpperCase()
                : "";
            const isSuspended = status === "SUCCESS" && outcomeStatus === "SUSPENDED";
            const isAppFailure = status === "FAILURE" || (status === "SUCCESS" && outcomeStatus === "FAILED");
            const isActiveAlready = status === "SUCCESS" && outcomeStatus === "ACTIVE";
            const succeeded = status === "SUCCESS" && !isSuspended && !isAppFailure;

            const message = status === "UNKNOWN"
                ? "Hunt status is unavailable."
                : isSuspended
                    ? "Scraping is suspended. Check Settings and reset suspension."
                    : isActiveAlready
                        ? "A hunt is already active for your account."
                        : isAppFailure
                            ? "Hunt failed. Check your credentials or scraping status."
                            : `Hunt finished with status: ${status}`;
            setScanLogs(prev => [...prev, `> ${message}`]);
            completeProgressSimulation(succeeded);
            if (status === "UNKNOWN" || isSuspended || isAppFailure || isActiveAlready) {
                updateScanProgress({ message, percentage: succeeded ? 100 : 0 });
            }
            if (isSuspended) {
                toast.error("Scraping is suspended. Update credentials or reset suspension.");
            } else if (isAppFailure) {
                toast.error("Hunt failed. Check your DULMS credentials or error logs.");
            }

            for (const key of ["dashboardData", "allHistoryData", "historyStats", "historyList", "dashboard_telemetry"]) {
                void queryClient.invalidateQueries({ queryKey: [key, userId] });
            }

            dismissTimer.current = setTimeout(() => {
                setActiveTaskId(null);
                setScanLogs([]);
                updateScanProgress({ message: "Shark resting in depths...", percentage: 0 });
            }, 3000);
        }
    }, [activeTaskId, taskStatus, taskStatusError, userId, queryClient, updateScanProgress, completeProgressSimulation]);

    return {
        dashboardData: data,
        isLoading,
        isError,
        error,
        runManualScan,
        startTracking,
        isScanning: !!activeTaskId,
        scanLogs,
    };
}
