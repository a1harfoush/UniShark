"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import AbsenceDrillDown from "@/components/dashboard/AbsenceDrillDown";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 10 * 60 * 1000,
      gcTime: 30 * 60 * 1000,
      refetchOnWindowFocus: false,
      refetchOnMount: false,
      refetchOnReconnect: false,
      retry: 1,
    },
  },
});

export default function AbsencePage() {
  return (
    <QueryClientProvider client={queryClient}>
      <AbsenceDrillDown />
    </QueryClientProvider>
  );
}