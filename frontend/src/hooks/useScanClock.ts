import { useEffect, useState } from "react";

/** Shared countdown + demo scan counter used across hero and CTA. */
export function useScanClock() {
  const [nextScan, setNextScan] = useState("00:01:47");

  useEffect(() => {
    let secs = 107;
    const id = window.setInterval(() => {
      secs--;
      if (secs < 0) {
        secs = 80 + Math.floor(Math.random() * 60);
      }
      const m = Math.floor(secs / 60);
      const s = secs % 60;
      setNextScan(`00:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`);
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  return { nextScan };
}
