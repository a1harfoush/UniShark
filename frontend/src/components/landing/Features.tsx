"use client";
import dynamic from "next/dynamic";

const SharkStream = dynamic(() => import("./SharkStream"), { ssr: false });

export default function Features() {
  return (
    <section id="features" className="relative overflow-hidden min-h-screen flex items-center py-20 md:py-16">
      {/* interactive background */}
      <SharkStream />

      {/* readability gradient over the stream */}
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(7,9,13,.78),rgba(7,9,13,.45)_38%,rgba(7,9,13,.82))]" />

      {/* content */}
      <div className="relative z-10 mx-auto w-full max-w-[1280px] px-6 py-4 md:py-12">
        <div
          className="mb-12 md:mb-10"
        >
          <div className="mb-4 text-[11px] md:text-[12px] font-bold tracking-[0.22em] md:tracking-[0.4em] text-landing-cyan/50 uppercase">
            {"// WHAT UNISHARK ACTUALLY WATCHES"}
          </div>
          <h2 className="font-px text-[clamp(34px,5.5vw,64px)] leading-[0.95] text-landing-bright [text-shadow:0_4px_40px_rgba(0,0,0,0.8)]">
            Not a dashboard.<br />
            <span className="text-landing-cyan">A watcher for the parts students forget to check.</span>
          </h2>
          <p className="mt-4 max-w-2xl text-[14px] leading-relaxed tracking-wide text-[#b8c2ce] font-tech">
            <span className="md:hidden">Tracks deadlines, absences, quizzes, grades, and registration seats.</span>
            <span className="hidden md:inline">UniShark turns a university portal from something you manually inspect into a monitored source of academic signals. It tracks the pages where small changes matter: deadlines, absence records, quizzes, grades, and course registration windows.</span>
          </p>
        </div>

        {/* Features Cards Grid (Three Rich Cards with Embedded Dashboards) */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 md:mt-10">
          
          {/* Card 1: Deadline & Registration Watch */}
          <article
            className="lift group relative flex flex-col overflow-hidden border border-landing-cyan/25 bg-[rgba(9,13,20,0.8)] p-5 md:p-8 backdrop-blur-md hover:border-landing-cyan/50 hover:bg-[rgba(12,18,28,0.88)] hover:shadow-[0_0_30px_rgba(137,221,255,0.06)]"
          >
            <span className="pointer-events-none absolute right-4 top-2 font-px text-3xl text-landing-cyan/[0.08] transition-all duration-300 group-hover:scale-110 group-hover:text-landing-cyan/20">01</span>
            
            {/* Corner brackets */}
            <span className="absolute -left-px -top-px h-4.5 w-4.5 border-l-2 border-t-2 border-landing-cyan/40 transition-all duration-300 group-hover:h-6 group-hover:w-6 group-hover:border-landing-cyan" />
            <span className="absolute -right-px -bottom-px h-4.5 w-4.5 border-r-2 border-b-2 border-landing-cyan/40 transition-all duration-300 group-hover:h-6 group-hover:w-6 group-hover:border-landing-cyan" />

            <h3 className="mb-2 text-[16px] font-bold uppercase tracking-[0.15em] text-landing-cyan flex items-center gap-1.5 font-tech">
              <span>⚡</span> Deadline Watch
            </h3>
            <p className="hidden text-[14px] leading-relaxed text-[#cbd5e1] mb-6 font-tech md:block">
              Detects new assignments, shifted due dates, quizzes, seat availability, and registration window updates before they disappear into the portal noise.
            </p>
            <p className="mb-4 font-tech text-[12.5px] leading-snug text-[#cbd5e1] md:hidden">
              New deadlines, quizzes, and seats surfaced fast.
            </p>
            
            {/* Embedded Schedule Widget */}
            <div className="mt-auto border border-landing-cyan/20 bg-black/55 p-4 md:p-5 font-tech text-[11px] md:text-[12px] shadow-[inset_0_1px_12px_rgba(137,221,255,0.05)]">
              <div className="mb-3 flex items-center gap-1.5 text-[10.5px] tracking-[0.22em] text-landing-yellow font-bold uppercase">
                <span className="dot dot-y animate-pulse" /> {"// TACTICAL SCHEDULE"}
              </div>
              <div className="space-y-3 text-landing-muted">
                <div className="flex items-center justify-between border-b border-landing-cyan/[0.06] pb-1.5">
                  <span className="flex items-center gap-1.5">
                    <span className="text-landing-red">●</span>
                    <span className="text-white">Deadline: Math HW 4</span>
                  </span>
                  <span className="text-landing-cyan/75 font-semibold">Sunday</span>
                </div>
                <div className="flex items-center justify-between border-b border-landing-cyan/[0.06] pb-1.5">
                  <span className="flex items-center gap-1.5">
                    <span className="text-landing-yellow">◆</span>
                    <span className="text-white">Exam: DB Midterm</span>
                  </span>
                  <span className="text-landing-cyan/75 font-semibold">June 4</span>
                </div>
                <div className="flex items-center justify-between border-b border-landing-cyan/[0.06] pb-1.5">
                  <span className="flex items-center gap-1.5">
                    <span className="text-landing-cyan">■</span>
                    <span className="text-white">Quiz: CSC322 Quiz 2</span>
                  </span>
                  <span className="text-landing-cyan/75 font-semibold">June 5</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <span className="text-landing-green anim-blink font-bold">🗲</span>
                    <span className="text-landing-green font-bold">DB-301: Seat Opened</span>
                  </span>
                  <span className="text-landing-green font-bold tracking-wider">ACTIVE</span>
                </div>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-1.5">
              {["PORTAL", "DEADLINES", "SEAT-ALERTS"].map((t) => (
                <span key={t} className="border border-landing-cyan/15 px-2 py-0.5 text-[10px] tracking-[0.15em] text-[#b8c2ce] font-tech bg-landing-cyan/[0.02]">{t}</span>
              ))}
            </div>
          </article>

          {/* Card 2: Absence Risk */}
          <article
            className="lift group relative flex flex-col overflow-hidden border border-landing-cyan/25 bg-[rgba(9,13,20,0.8)] p-5 md:p-8 backdrop-blur-md hover:border-landing-cyan/50 hover:bg-[rgba(12,18,28,0.88)] hover:shadow-[0_0_30px_rgba(137,221,255,0.06)]"
          >
            <span className="pointer-events-none absolute right-4 top-2 font-px text-3xl text-landing-cyan/[0.08] transition-all duration-300 group-hover:scale-110 group-hover:text-landing-cyan/20">02</span>
            
            {/* Corner brackets */}
            <span className="absolute -left-px -top-px h-4.5 w-4.5 border-l-2 border-t-2 border-landing-cyan/40 transition-all duration-300 group-hover:h-6 group-hover:w-6 group-hover:border-landing-cyan" />
            <span className="absolute -right-px -bottom-px h-4.5 w-4.5 border-r-2 border-b-2 border-landing-cyan/40 transition-all duration-300 group-hover:h-6 group-hover:w-6 group-hover:border-landing-cyan" />

            <h3 className="mb-2 text-[16px] font-bold uppercase tracking-[0.15em] text-landing-cyan flex items-center gap-1.5 font-tech">
              <span>⚙</span> Absence Risk
            </h3>
            <p className="hidden text-[14px] leading-relaxed text-[#cbd5e1] mb-6 font-tech md:block">
              Tracks absence counters per course and flags subjects getting close to the danger zone, so the student can act before it becomes a problem.
            </p>
            <p className="mb-4 font-tech text-[12.5px] leading-snug text-[#cbd5e1] md:hidden">
              Risky absence counts become clear before they hurt.
            </p>
            
            {/* Embedded Absence Ledger Widget */}
            <div className="mt-auto border border-landing-cyan/20 bg-black/55 p-4 md:p-5 font-tech text-[11px] md:text-[12px] shadow-[inset_0_1px_12px_rgba(137,221,255,0.05)]">
              <div className="mb-3 flex items-center gap-1.5 text-[10.5px] tracking-[0.22em] text-landing-cyan font-bold uppercase">
                <span className="dot dot-c animate-pulse" /> {"// ABSENCE LEDGER"}
              </div>
              <div className="space-y-3">
                <div className="flex justify-between items-center text-landing-muted border-b border-landing-cyan/[0.06] pb-1.5">
                  <span className="text-white">Machine Learning</span>
                  <div className="flex items-center gap-2">
                    <span className="text-landing-cyan/80 font-semibold">4/6</span>
                    <span className="text-landing-red tracking-wider font-bold text-[12.5px]">●●●●<span className="text-landing-muted/20">○○</span></span>
                    <span className="text-landing-red font-bold text-[9px] border border-landing-red/30 px-1.5 py-0.5 leading-none bg-landing-red/[0.06]">HIGH</span>
                  </div>
                </div>
                <div className="flex justify-between items-center text-landing-muted border-b border-landing-cyan/[0.06] pb-1.5">
                  <span className="text-white">Database Systems</span>
                  <div className="flex items-center gap-2">
                    <span className="text-landing-cyan/80 font-semibold">2/6</span>
                    <span className="text-landing-green tracking-wider font-bold text-[12.5px]">●●<span className="text-landing-muted/20">○○○○</span></span>
                    <span className="text-landing-green font-bold text-[9px] border border-landing-green/30 px-1.5 py-0.5 leading-none bg-landing-green/[0.06]">LOW</span>
                  </div>
                </div>
                <div className="flex justify-between items-center text-landing-muted">
                  <span className="text-white">Calculus III</span>
                  <div className="flex items-center gap-2">
                    <span className="text-landing-cyan/80 font-semibold">3/6</span>
                    <span className="text-landing-yellow tracking-wider font-bold text-[12.5px]">●●●<span className="text-landing-muted/20">○○○</span></span>
                    <span className="text-landing-yellow font-bold text-[9px] border border-landing-yellow/30 px-1.5 py-0.5 leading-none bg-landing-yellow/[0.06]">MID</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-1.5">
              {["ATTENDANCE", "LEDGER", "RISK-METRICS"].map((t) => (
                <span key={t} className="border border-landing-cyan/15 px-2 py-0.5 text-[10px] tracking-[0.15em] text-[#b8c2ce] font-tech bg-landing-cyan/[0.02]">{t}</span>
              ))}
            </div>
          </article>

          {/* Card 3: Academic Timeline */}
          <article
            className="lift group relative flex flex-col overflow-hidden border border-landing-cyan/25 bg-[rgba(9,13,20,0.8)] p-5 md:p-8 backdrop-blur-md hover:border-landing-cyan/50 hover:bg-[rgba(12,18,28,0.88)] hover:shadow-[0_0_30px_rgba(137,221,255,0.06)]"
          >
            <span className="pointer-events-none absolute right-4 top-2 font-px text-3xl text-landing-cyan/[0.08] transition-all duration-300 group-hover:scale-110 group-hover:text-landing-cyan/20">03</span>
            
            {/* Corner brackets */}
            <span className="absolute -left-px -top-px h-4.5 w-4.5 border-l-2 border-t-2 border-landing-cyan/40 transition-all duration-300 group-hover:h-6 group-hover:w-6 group-hover:border-landing-cyan" />
            <span className="absolute -right-px -bottom-px h-4.5 w-4.5 border-r-2 border-b-2 border-landing-cyan/40 transition-all duration-300 group-hover:h-6 group-hover:w-6 group-hover:border-landing-cyan" />

            <h3 className="mb-2 text-[16px] font-bold uppercase tracking-[0.15em] text-landing-cyan flex items-center gap-1.5 font-tech">
              <span>◈</span> Academic Timeline
            </h3>
            <p className="hidden text-[14px] leading-relaxed text-[#cbd5e1] mb-6 font-tech md:block">
              Turns scattered portal updates into a readable timeline, so the student can see what changed, when it changed, and why it matters.
            </p>
            <p className="mb-4 font-tech text-[12.5px] leading-snug text-[#cbd5e1] md:hidden">
              Every change lands in one readable timeline.
            </p>
            
            {/* Embedded Timeline Widget */}
            <div className="mt-auto border border-landing-cyan/20 bg-black/55 p-4 md:p-5 font-tech text-[11px] md:text-[12px] shadow-[inset_0_1px_12px_rgba(137,221,255,0.05)]">
              <div className="mb-3 flex items-center justify-between text-[10.5px] tracking-[0.22em] text-landing-green font-bold uppercase">
                <span><span className="dot dot-g animate-pulse" /> {"// TIMELINE STATUS"}</span>
                <span className="text-landing-green/80 font-bold border border-landing-green/30 px-1 py-px text-[9px] bg-landing-green/[0.02]">METRICS</span>
              </div>
              <div className="space-y-3 text-landing-muted">
                <div className="flex justify-between items-center border-b border-landing-cyan/[0.06] pb-1.5">
                  <span className="text-[#cbd5e1]">Deadlines (next 7 days)</span>
                  <span className="font-bold text-landing-cyan text-[13px]">2</span>
                </div>
                <div className="flex justify-between items-center border-b border-landing-cyan/[0.06] pb-1.5">
                  <span className="text-[#cbd5e1]">Quizzes (next 7 days)</span>
                  <span className="font-bold text-landing-cyan text-[13px]">1</span>
                </div>
                
                {/* Mini log stream */}
                <div className="pt-2.5 space-y-1.5 text-[10.5px] border-t border-landing-cyan/20 bg-black/30 p-2 -mx-2 mt-2">
                  <div className="truncate">
                    <span className="text-landing-cyan/45 mr-1.5 font-semibold">19:21:22</span>
                    <span className="text-landing-green font-bold mr-1.5">[OK]</span>
                    <span className="text-white font-medium">CSC301 :: Grade posted: A-</span>
                  </div>
                  <div className="truncate">
                    <span className="text-landing-cyan/45 mr-1.5 font-semibold">19:21:28</span>
                    <span className="text-landing-green font-bold mr-1.5">[OK]</span>
                    <span className="text-white font-medium">Alert sent :: 0.2s</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-1.5">
              {["TIMELINE", "SCANS", "HISTORY"].map((t) => (
                <span key={t} className="border border-landing-cyan/15 px-2 py-0.5 text-[10px] tracking-[0.15em] text-[#b8c2ce] font-tech bg-landing-cyan/[0.02]">{t}</span>
              ))}
            </div>
          </article>

        </div>
      </div>
    </section>
  );
}


