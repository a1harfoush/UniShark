"use client";

import AppProviders from "@/components/providers/AppProviders";
import AuthGuard from "@/components/auth/AuthGuard";
import Header from "@/components/layout/Header";
import BugReportButton from "@/components/ui/BugReportButton";
import { DashboardProvider } from "@/lib/context/DashboardContext";

export default function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AuthGuard>
      <AppProviders>
        <DashboardProvider>
          <div className="min-h-screen flex flex-col">
            <Header />
            <main className="flex-grow container mx-auto p-3 md:p-6 lg:p-8 max-w-7xl">
              {children}
            </main>

            {/* Floating Bug Report Button */}
            <div className="fixed bottom-6 right-6 z-40">
              <BugReportButton
                variant="icon"
                className="shadow-lg shadow-accent-primary/20 hover:shadow-accent-primary/40 transition-shadow"
              />
            </div>
          </div>
        </DashboardProvider>
      </AppProviders>
    </AuthGuard>
  );
}