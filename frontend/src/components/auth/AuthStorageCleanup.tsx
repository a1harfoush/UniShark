"use client";

import { useAuth, useUser } from "@clerk/nextjs";
import { useEffect, useRef } from "react";

function purgeAcademicLocalStorage(preserveUserId?: string) {
  if (typeof window === "undefined") return;
  try {
    const keys = Object.keys(window.localStorage);
    for (const key of keys) {
      const isAcademicKey =
        key.startsWith("userScrapeData_") || key.startsWith("dashboardData_");
      if (!isAcademicKey) continue;
      if (preserveUserId && key.includes(preserveUserId)) continue;
      window.localStorage.removeItem(key);
    }
  } catch {
    // Ignore storage access restrictions
  }
}

export default function AuthStorageCleanup() {
  const { isLoaded, isSignedIn } = useAuth();
  const { user } = useUser();
  const lastUserId = useRef<string | null>(null);

  useEffect(() => {
    if (!isLoaded) return;

    if (!isSignedIn) {
      purgeAcademicLocalStorage();
      lastUserId.current = null;
      return;
    }

    if (user?.id) {
      if (lastUserId.current && lastUserId.current !== user.id) {
        purgeAcademicLocalStorage(user.id);
      }
      lastUserId.current = user.id;
    }
  }, [isLoaded, isSignedIn, user?.id]);

  return null;
}
