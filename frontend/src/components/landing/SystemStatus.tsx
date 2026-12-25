"use client";
import type { ReactNode } from "react";
import { useLandingLanguage } from "./language";

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex justify-between border-b border-landing-cyan/[0.055] py-[5px] text-[10px]">
      <span className="text-landing-muted">{label}</span>
      {children}
    </div>
  );
}

export default function SystemStatus({ nextScan }: { nextScan: string }) {
  const { isArabic } = useLandingLanguage();
  return (
    <div className="panel w-full max-w-[380px] p-3.5 mx-auto font-tech">
      <div className="mb-2.5 border-b border-landing-cyan/10 pb-1.5 text-[10px] tracking-[0.18em] text-landing-cyan">
        {isArabic ? "// مثال لحالة النظام" : "// SYSTEM STATUS · DEMO"}
      </div>
      <Row label={isArabic ? "بوابة الجامعة" : "Portal Adapter"}>
        <span className="font-bold text-landing-bright">DULMS</span>
      </Row>
      <Row label={isArabic ? "الفحص القادم" : "Next Hunt"}>
        <span dir="ltr" className="font-bold text-landing-bright tabular-nums">{nextScan}</span>
      </Row>
      <Row label={isArabic ? "قنوات التنبيه" : "Alert Channels"}>
        <span className="font-bold text-landing-bright">{isArabic ? "٣ قنوات متاحة" : "3 Available"}</span>
      </Row>
      <Row label={isArabic ? "كلمة المرور" : "Password"}>
        <span className="font-bold text-landing-bright">{isArabic ? "مشفّرة" : "Encrypted"}</span>
      </Row>
    </div>
  );
}


