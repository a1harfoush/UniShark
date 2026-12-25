"use client";

import { useEffect, useRef, useState } from "react";
import { useLandingLanguage } from "./language";

const BOOT_SEEN_KEY = "unishark.bootSeen";
const english = ["PORTAL MONITOR ONLINE", "DIFF ENGINE READY", "ALERT CHANNELS ARMED"];
const arabic = ["متابعة البوابة متاحة", "المقارنة جاهزة", "قنوات التنبيه جاهزة"];

export default function BootOverlay() {
  const { isArabic } = useLandingLanguage();
  const lines = isArabic ? arabic : english;
  const dialog = useRef<HTMLDialogElement>(null);
  const eligible = useRef<boolean | null>(null);
  const [lineCount, setLineCount] = useState(0);

  useEffect(() => {
    const overlay = dialog.current;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!overlay || motion.matches) return;

    try {
      eligible.current ??= localStorage.getItem(BOOT_SEEN_KEY) !== "true";
      if (!eligible.current) return;
      localStorage.setItem(BOOT_SEEN_KEY, "true");
    } catch {
      return;
    }

    overlay.showModal();
    const timers = lines.map((_, index) =>
      window.setTimeout(() => setLineCount(index + 1), index * 260)
    );
    const timer = window.setTimeout(() => overlay.close(), 1050);
    const onMotionChange = () => {
      if (motion.matches) overlay.close();
    };
    motion.addEventListener("change", onMotionChange);

    return () => {
      timers.forEach(window.clearTimeout);
      window.clearTimeout(timer);
      motion.removeEventListener("change", onMotionChange);
      overlay.close();
    };
  }, [lines]);

  return (
    <dialog ref={dialog} aria-label={isArabic ? "مقدمة UniShark" : "UniShark intro"} className="boot-overlay m-0 h-full w-full max-h-none max-w-none" onClick={() => dialog.current?.close()}>
      <div className="boot-terminal mx-auto">
        <div className="boot-header">{isArabic ? "UniShark · بدء سريع" : "UNI_SHARK · QUICK START"}</div>
        {lines.slice(0, lineCount).map((line) => <div key={line} className="boot-line text-landing-cyan">{line}</div>)}
        <span className="boot-cursor" aria-hidden="true" />
      </div>
      <button className="boot-skip" type="button">{isArabic ? "تخطَّ المقدمة ←" : "Skip intro →"}</button>
      <div className="boot-progress" aria-hidden="true" style={{ width: `${lineCount / lines.length * 100}%` }} />
    </dialog>
  );
}
