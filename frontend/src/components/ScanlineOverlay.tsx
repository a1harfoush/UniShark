"use client";

import { usePathname } from "next/navigation";

export default function ScanlineOverlay() {
  const pathname = usePathname();

  if (pathname === "/") {
    return null;
  }

  return <div className="scanline-overlay" aria-hidden="true" />;
}
