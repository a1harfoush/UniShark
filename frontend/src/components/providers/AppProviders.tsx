"use client";

import { useState, type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "react-hot-toast";

export default function AppProviders({ children }: { children: ReactNode }) {
  const [client] = useState(() => new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 5 * 60 * 1000,
        gcTime: 30 * 60 * 1000,
        refetchOnWindowFocus: false,
        retry: 1,
      },
    },
  }));

  return (
    <QueryClientProvider client={client}>
      {children}
      <Toaster position="bottom-right" containerStyle={{ bottom: 72 }}
        toastOptions={{ className: "font-body border border-state-disabled !bg-background-secondary !text-text-primary" }}
      />
    </QueryClientProvider>
  );
}
