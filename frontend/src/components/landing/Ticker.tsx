"use client";
import { useLandingLanguage } from "./language";
const ITEMS: { tag: string; text: string; color: string }[] = [
  { tag: "[OK]", text: "HUNT :: 2 NEW ASSIGNMENTS FOUND", color: "text-landing-green" },
  { tag: "[WARN]", text: "ABSENCE :: CALCULUS III DETECTED", color: "text-landing-yellow" },
  { tag: "[INFO]", text: "REDIS :: DIFF SNAPSHOT STORED", color: "text-landing-cyan" },
  { tag: "[OK]", text: "DISPATCH :: ALERT DELIVERED", color: "text-landing-green" },
  { tag: "[INFO]", text: "GRADES :: DATABASE SYSTEMS UPDATED", color: "text-landing-cyan" },
  { tag: "[WARN]", text: "QUIZ :: CSC322 DEADLINE MOVED", color: "text-landing-yellow" },
];

const ARABIC_ITEMS = [
  { tag: "[جديد]", text: "تم رصد تكليفين جديدين", color: "text-landing-green" },
  { tag: "[تنبيه]", text: "غياب في التفاضل والتكامل ٣", color: "text-landing-yellow" },
  { tag: "[تحديث]", text: "تم حفظ بيانات الفحص", color: "text-landing-cyan" },
  { tag: "[تم]", text: "وصل التنبيه", color: "text-landing-green" },
  { tag: "[درجات]", text: "تحديث درجات نظم قواعد البيانات", color: "text-landing-cyan" },
  { tag: "[تنبيه]", text: "تغيّر موعد اختبار CSC322", color: "text-landing-yellow" },
];

export default function Ticker() {
  const { isArabic } = useLandingLanguage();
  const items = isArabic ? ARABIC_ITEMS : ITEMS;
  const row = [...items, ...items];
  return (
    <div 
      aria-hidden="true"
      className="relative z-10 overflow-hidden border-y border-landing-cyan/15 bg-[rgba(13,15,22,0.78)] backdrop-blur-sm opacity-60"
      style={{
        maskImage: "linear-gradient(90deg, transparent, #fff 24px, #fff calc(100% - 24px), transparent)",
        WebkitMaskImage: "linear-gradient(90deg, transparent, #fff 24px, #fff calc(100% - 24px), transparent)"
      }}
    >
      <div className="ticker-track" dir="ltr">
        {row.map((it, i) => (
          <div
            key={i}
            dir={isArabic ? "rtl" : "ltr"}
            className="whitespace-nowrap border-r border-landing-cyan/10 px-7 py-2 text-[10px] tracking-[0.18em] text-landing-muted"
          >
            <span className={it.color}>{it.tag}</span> {it.text}
          </div>
        ))}
      </div>
    </div>
  );
}


