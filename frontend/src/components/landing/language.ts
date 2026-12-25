"use client";

import { createContext, useContext } from "react";

export const LandingLanguage = createContext({ isArabic: false });

export function useLandingLanguage() {
  return useContext(LandingLanguage);
}
