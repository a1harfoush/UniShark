"use client";

import { useState } from "react";
import TestimonialButton from "@/components/ui/TestimonialButton";

const filters = ["ALL", "ABSENCE_SAVE", "DEADLINE", "GRADES"] as const;
const beats = ["INTERCEPTED_ALERT", "STUDENT_REACTION", "OUTCOME"] as const;

const reports = [
  {
    title: "6-Absence Deprivation Save",
    category: "ABSENCE_SAVE",
    replay: [
      "A new Database Systems absence brought one student to 5 out of 6 for the course.",
      "They checked the attendance ledger and rearranged their commute to make the remaining labs.",
      "They stayed at five absences and kept their eligibility for the final exam.",
    ],
  },
  {
    title: "Midnight Quiz Deadline Shift",
    category: "DEADLINE",
    replay: [
      "A Telegram Lock-In alert flagged an Algorithms quiz moving from the following evening to midnight that same night.",
      "The student checked the new closing time in DULMS after getting home and started the quiz.",
      "They submitted the quiz before the revised window closed.",
    ],
  },
  {
    title: "Gradebook Drop Alert",
    category: "GRADES",
    replay: [
      "The gradebook alert showed a Networks lab score of 2/10 even though the returned worksheet showed 8/10.",
      "The student took the worksheet and the DULMS entry to the TA during office hours.",
      "The TA reviewed the entry and corrected the score while grades were still open for changes.",
    ],
  },
  {
    title: "Course Registration Window",
    category: "DEADLINE",
    replay: [
      "The monitor surfaced the registration closing time and an open group for a core course.",
      "The student checked for timetable clashes and selected the available group in DULMS.",
      "They confirmed their registration before the window closed.",
    ],
  },
] as const;

function ReportCard({ report }: { report: (typeof reports)[number] }) {
  const [beat, setBeat] = useState(0);

  return (
    <article className="panel flex min-w-0 flex-col gap-4 p-4 sm:p-6">
      <div className="corners pointer-events-none absolute inset-0" aria-hidden="true" />
      <div>
        <p className="text-xs text-landing-cyan">{report.category}</p>
        <h3 className="mt-1 font-px text-2xl leading-none text-landing-bright">{report.title}</h3>
      </div>
      <div className="min-h-[5.5rem] flex-1 border-l border-landing-cyan/30 pl-3" aria-live="polite" aria-atomic="true">
        <p className="text-xs text-landing-green">{`0${beat + 1} ${beats[beat]}`}</p>
        <p className="mt-2 text-sm leading-relaxed text-landing-soft">{report.replay[beat]}</p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className="border border-landing-cyan/30 px-3 py-2 text-xs text-landing-cyan hover:border-landing-cyan" onClick={() => setBeat((beat + 1) % beats.length)}>
          {"> REPLAY_LOG"}
        </button>
        {beats.map((label, index) => (
          <button key={label} type="button" aria-label={`0${index + 1} ${label}`} aria-pressed={index === beat} onClick={() => setBeat(index)}
            className="border border-landing-cyan/20 px-2.5 py-2 text-xs text-landing-soft hover:text-landing-cyan aria-pressed:border-landing-green/60 aria-pressed:text-landing-green">
            {index + 1}
          </button>
        ))}
      </div>
    </article>
  );
}

export default function Testimonials() {
  const [filter, setFilter] = useState<(typeof filters)[number]>("ALL");

  return (
    <section id="reports" aria-labelledby="reports-heading" className="relative scroll-mt-8 border-t border-landing-cyan/15 font-tech">
      <div className="grid-bg pointer-events-none absolute inset-0" aria-hidden="true" />
      <div className="relative mx-auto max-w-[1240px] px-5 py-12 sm:px-8 md:px-12 md:py-16">
        <p className="text-xs tracking-[0.18em] text-landing-cyan">{"// STUDENT EXPERIENCES"}</p>
        <h2 id="reports-heading" className="mt-2 font-px text-4xl leading-none text-landing-bright">Intercepted Field Reports</h2>
        <p className="mt-2 text-sm text-landing-soft">Illustrative replays from Delta University.</p>
        <div className="my-5 flex flex-wrap gap-2" role="group" aria-label="Filter reports">
          {filters.map((category) => (
            <button key={category} type="button" aria-pressed={filter === category} onClick={() => setFilter(category)}
              className="border border-landing-cyan/25 px-3 py-2 text-xs text-landing-soft hover:text-landing-cyan aria-pressed:border-landing-cyan aria-pressed:bg-landing-cyan/10 aria-pressed:text-landing-cyan">
              {category}
            </button>
          ))}
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {reports.filter((report) => filter === "ALL" || filter === report.category).map((report) => <ReportCard key={report.title} report={report} />)}
        </div>
        <TestimonialButton className="btn-secondary mt-6" />
      </div>
    </section>
  );
}
