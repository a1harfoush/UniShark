"use client";
import type { ReactNode } from "react";

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex justify-between border-b border-landing-cyan/[0.055] py-[5px] text-[10px]">
      <span className="text-landing-muted">{label}</span>
      {children}
    </div>
  );
}

export default function SystemStatus({ nextScan }: { nextScan: string }) {
  return (
    <div aria-live="polite" className="panel w-full max-w-[380px] p-3.5 mx-auto font-tech">
      <div className="mb-2.5 border-b border-landing-cyan/10 pb-1.5 text-[10px] tracking-[0.18em] text-landing-cyan">
        {"// SYSTEM STATUS"}
      </div>
      <Row label="Portal Adapter">
        <span className="font-bold text-landing-bright">DULMS</span>
      </Row>
      <Row label="Next Hunt">
        <span className="font-bold text-landing-bright tabular-nums">{nextScan}</span>
      </Row>
      <Row label="Alert Channels">
        <span className="font-bold text-landing-bright">3 Active</span>
      </Row>
      <Row label="Credentials">
        <span className="font-bold text-landing-bright">Encrypted</span>
      </Row>
    </div>
  );
}


