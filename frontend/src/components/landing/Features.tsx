"use client";
import dynamic from "next/dynamic";
import { useLandingLanguage } from "./language";

const SharkStream = dynamic(() => import("./SharkStream"), { ssr: false });

export default function Features() {
  const { isArabic } = useLandingLanguage();

  return (
    <section id="features" className="relative overflow-hidden min-h-screen flex items-center py-20 md:py-16">
      {/* interactive background */}
      <div dir="ltr" aria-hidden="true"><SharkStream /></div>

      {/* readability gradient over the stream */}
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(7,9,13,.78),rgba(7,9,13,.45)_38%,rgba(7,9,13,.82))]" />

      {/* content */}
      <div className="relative z-10 mx-auto w-full max-w-[1280px] px-6 py-4 md:py-12">
        <div
          className="mb-12 md:mb-10"
        >
          <div className="mb-4 text-[11px] md:text-[12px] font-bold tracking-[0.22em] md:tracking-[0.4em] text-landing-cyan/50 uppercase">
            {isArabic ? "// ما الذي يتابعه UniShark؟" : "// WHAT UNISHARK ACTUALLY WATCHES"}
          </div>
          <h2 className="font-px text-[clamp(34px,5.5vw,64px)] leading-[0.95] text-landing-bright [text-shadow:0_4px_40px_rgba(0,0,0,0.8)]">
            {isArabic ? "تابع دراستك بسهولة." : "One place to track"}<br />
            <span className="text-landing-cyan">{isArabic ? "ولا تفوّت أي تغيير مهم." : "your courses and deadlines."}</span>
          </h2>
          <p className="mt-4 max-w-2xl text-[14px] leading-relaxed tracking-wide text-[#b8c2ce] font-tech">
            <span className="md:hidden">{isArabic ? "تابع مواعيد التسليم والغياب والاختبارات والدرجات والمقاعد المتاحة للتسجيل." : "Tracks deadlines, absences, quizzes, grades, and registration seats."}</span>
            <span className="hidden md:inline">
              {isArabic
                ? "يتابع UniShark بوابة الجامعة نيابةً عنك ويُطلعك على أي تغيير في مواعيد التسليم، وسجلّ الغياب، والاختبارات، والدرجات، ومواعيد تسجيل المواد."
                : "UniShark turns a university portal from something you manually inspect into a monitored source of academic signals. It tracks the pages where small changes matter: deadlines, absence records, quizzes, grades, and course registration windows."}
            </span>
          </p>
        </div>

        {/* Features Cards Grid (Three Rich Cards with Embedded Dashboards) */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 md:mt-10">
          
          {/* Card 1: Deadline & Registration Watch */}
          <article
            className="lift group relative flex flex-col overflow-hidden border border-landing-cyan/25 bg-[rgba(9,13,20,0.8)] p-5 md:p-8 backdrop-blur-md hover:border-landing-cyan/50 hover:bg-[rgba(12,18,28,0.88)] hover:shadow-[0_0_30px_rgba(137,221,255,0.06)]"
          >
            <span className="pointer-events-none absolute end-4 top-2 font-px text-3xl text-landing-cyan/[0.08] transition-all duration-300 group-hover:scale-110 group-hover:text-landing-cyan/20">01</span>
            
            {/* Corner brackets */}
            <span className="absolute -left-px -top-px h-4.5 w-4.5 border-l-2 border-t-2 border-landing-cyan/40 transition-all duration-300 group-hover:h-6 group-hover:w-6 group-hover:border-landing-cyan" />
            <span className="absolute -right-px -bottom-px h-4.5 w-4.5 border-r-2 border-b-2 border-landing-cyan/40 transition-all duration-300 group-hover:h-6 group-hover:w-6 group-hover:border-landing-cyan" />

            <h3 className="mb-2 text-[16px] font-bold uppercase tracking-[0.15em] text-landing-cyan flex items-center gap-1.5 font-tech">
              <span>⚡</span> {isArabic ? "متابعة المواعيد" : "Deadline Watch"}
            </h3>
            <p className="hidden text-[14px] leading-relaxed text-[#cbd5e1] mb-6 font-tech md:block">
              {isArabic
                ? "اعرف متى يُضاف واجب أو اختبار، أو يتغيّر موعد التسليم، أو يتاح مقعد في مادة تريد تسجيلها."
                : "Detects new assignments, shifted due dates, quizzes, seat availability, and registration window updates before they disappear into the portal noise."}
            </p>
            <p className="mb-4 font-tech text-[12.5px] leading-snug text-[#cbd5e1] md:hidden">
              {isArabic ? "تنبيهات بالمواعيد والاختبارات الجديدة والمقاعد المتاحة." : "New deadlines, quizzes, and seats surfaced fast."}
            </p>
            
            {/* Embedded Schedule Widget */}
            <div className="mt-auto border border-landing-cyan/20 bg-black/55 p-4 md:p-5 font-tech text-[11px] rtl:text-xs md:text-[12px] shadow-[inset_0_1px_12px_rgba(137,221,255,0.05)]">
              <div className="mb-3 flex items-center gap-1.5 text-[10.5px] rtl:text-xs tracking-[0.22em] text-landing-yellow font-bold uppercase">
                <span className="dot dot-y animate-pulse" /> {isArabic ? "// المواعيد القادمة" : "// TACTICAL SCHEDULE"}
              </div>
              <div className="space-y-3 text-landing-muted">
                <div className="flex items-center justify-between gap-2 border-b border-landing-cyan/[0.06] pb-1.5">
                  <span className="flex items-center gap-1.5">
                    <span className="text-landing-red">●</span>
                    <span className="text-white">{isArabic ? "تسليم واجب الرياضيات ٤" : "Deadline: Math HW 4"}</span>
                  </span>
                  <span className="shrink-0 text-landing-cyan/75 font-semibold">{isArabic ? "الأحد" : "Sunday"}</span>
                </div>
                <div className="flex items-center justify-between gap-2 border-b border-landing-cyan/[0.06] pb-1.5">
                  <span className="flex items-center gap-1.5">
                    <span className="text-landing-yellow">◆</span>
                    <span className="text-white">{isArabic ? "امتحان منتصف الفصل لقواعد البيانات" : "Exam: DB Midterm"}</span>
                  </span>
                  <span className="shrink-0 text-landing-cyan/75 font-semibold">{isArabic ? "٤ يونيو" : "June 4"}</span>
                </div>
                <div className="flex items-center justify-between gap-2 border-b border-landing-cyan/[0.06] pb-1.5">
                  <span className="flex items-center gap-1.5">
                    <span className="text-landing-cyan">■</span>
                    <span className="text-white">{isArabic ? "الاختبار الثاني لمادة CSC322" : "Quiz: CSC322 Quiz 2"}</span>
                  </span>
                  <span className="shrink-0 text-landing-cyan/75 font-semibold">{isArabic ? "٥ يونيو" : "June 5"}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <span className="text-landing-green anim-blink font-bold">🗲</span>
                    <span className="text-landing-green font-bold">{isArabic ? "مقعد متاح في DB-301" : "DB-301: Seat Opened"}</span>
                  </span>
                  <span className="text-landing-green font-bold tracking-wider">{isArabic ? "متاح الآن" : "ACTIVE"}</span>
                </div>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-1.5">
              {(isArabic ? ["البوابة", "المواعيد", "المقاعد المتاحة"] : ["PORTAL", "DEADLINES", "SEAT-ALERTS"]).map((t) => (
                <span key={t} className="border border-landing-cyan/15 px-2 py-0.5 text-[10px] rtl:text-xs tracking-[0.15em] text-[#b8c2ce] font-tech bg-landing-cyan/[0.02]">{t}</span>
              ))}
            </div>
          </article>

          {/* Card 2: Absence Risk */}
          <article
            className="lift group relative flex flex-col overflow-hidden border border-landing-cyan/25 bg-[rgba(9,13,20,0.8)] p-5 md:p-8 backdrop-blur-md hover:border-landing-cyan/50 hover:bg-[rgba(12,18,28,0.88)] hover:shadow-[0_0_30px_rgba(137,221,255,0.06)]"
          >
            <span className="pointer-events-none absolute end-4 top-2 font-px text-3xl text-landing-cyan/[0.08] transition-all duration-300 group-hover:scale-110 group-hover:text-landing-cyan/20">02</span>
            
            {/* Corner brackets */}
            <span className="absolute -left-px -top-px h-4.5 w-4.5 border-l-2 border-t-2 border-landing-cyan/40 transition-all duration-300 group-hover:h-6 group-hover:w-6 group-hover:border-landing-cyan" />
            <span className="absolute -right-px -bottom-px h-4.5 w-4.5 border-r-2 border-b-2 border-landing-cyan/40 transition-all duration-300 group-hover:h-6 group-hover:w-6 group-hover:border-landing-cyan" />

            <h3 className="mb-2 text-[16px] font-bold uppercase tracking-[0.15em] text-landing-cyan flex items-center gap-1.5 font-tech">
              <span>⚙</span> {isArabic ? "حدّ الغياب" : "Absence Risk"}
            </h3>
            <p className="hidden text-[14px] leading-relaxed text-[#cbd5e1] mb-6 font-tech md:block">
              {isArabic
                ? "تابع عدد مرات غيابك في كل مادة واحصل على تنبيه عند اقترابك من حدّ الحرمان من الامتحان."
                : "Tracks absence counters per course and flags subjects getting close to the danger zone, so the student can act before it becomes a problem."}
            </p>
            <p className="mb-4 font-tech text-[12.5px] leading-snug text-[#cbd5e1] md:hidden">
              {isArabic ? "اعرف متى تقترب من حدّ الغياب في كل مادة." : "Risky absence counts become clear before they hurt."}
            </p>
            
            {/* Embedded Absence Ledger Widget */}
            <div className="mt-auto border border-landing-cyan/20 bg-black/55 p-4 md:p-5 font-tech text-[11px] rtl:text-xs md:text-[12px] shadow-[inset_0_1px_12px_rgba(137,221,255,0.05)]">
              <div className="mb-3 flex items-center gap-1.5 text-[10.5px] rtl:text-xs tracking-[0.22em] text-landing-cyan font-bold uppercase">
                <span className="dot dot-c animate-pulse" /> {isArabic ? "// سجلّ الغياب" : "// ABSENCE LEDGER"}
              </div>
              <div className="space-y-3">
                <div className="flex flex-wrap justify-between gap-1 items-center text-landing-muted border-b border-landing-cyan/[0.06] pb-1.5">
                  <span className="text-white">{isArabic ? "تعلّم الآلة" : "Machine Learning"}</span>
                  <div className="flex shrink-0 items-center gap-2">
                    <span dir="ltr" className="text-landing-cyan/80 font-semibold">{isArabic ? "٤/٦" : "4/6"}</span>
                    <span className="text-landing-red tracking-wider font-bold text-[12.5px]">●●●●<span className="text-landing-muted/20">○○</span></span>
                    <span className="text-landing-red font-bold text-[9px] rtl:text-[11px] border border-landing-red/30 px-1.5 py-0.5 leading-none bg-landing-red/[0.06]">{isArabic ? "مرتفع" : "HIGH"}</span>
                  </div>
                </div>
                <div className="flex flex-wrap justify-between gap-1 items-center text-landing-muted border-b border-landing-cyan/[0.06] pb-1.5">
                  <span className="text-white">{isArabic ? "نظم قواعد البيانات" : "Database Systems"}</span>
                  <div className="flex shrink-0 items-center gap-2">
                    <span dir="ltr" className="text-landing-cyan/80 font-semibold">{isArabic ? "٢/٦" : "2/6"}</span>
                    <span className="text-landing-green tracking-wider font-bold text-[12.5px]">●●<span className="text-landing-muted/20">○○○○</span></span>
                    <span className="text-landing-green font-bold text-[9px] rtl:text-[11px] border border-landing-green/30 px-1.5 py-0.5 leading-none bg-landing-green/[0.06]">{isArabic ? "منخفض" : "LOW"}</span>
                  </div>
                </div>
                <div className="flex flex-wrap justify-between gap-1 items-center text-landing-muted">
                  <span className="text-white">{isArabic ? "التفاضل والتكامل ٣" : "Calculus III"}</span>
                  <div className="flex shrink-0 items-center gap-2">
                    <span dir="ltr" className="text-landing-cyan/80 font-semibold">{isArabic ? "٣/٦" : "3/6"}</span>
                    <span className="text-landing-yellow tracking-wider font-bold text-[12.5px]">●●●<span className="text-landing-muted/20">○○○</span></span>
                    <span className="text-landing-yellow font-bold text-[9px] rtl:text-[11px] border border-landing-yellow/30 px-1.5 py-0.5 leading-none bg-landing-yellow/[0.06]">{isArabic ? "متوسط" : "MID"}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-1.5">
              {(isArabic ? ["الحضور", "سجلّ الغياب", "مؤشرات الخطر"] : ["ATTENDANCE", "LEDGER", "RISK-METRICS"]).map((t) => (
                <span key={t} className="border border-landing-cyan/15 px-2 py-0.5 text-[10px] rtl:text-xs tracking-[0.15em] text-[#b8c2ce] font-tech bg-landing-cyan/[0.02]">{t}</span>
              ))}
            </div>
          </article>

          {/* Card 3: Academic Timeline */}
          <article
            className="lift group relative flex flex-col overflow-hidden border border-landing-cyan/25 bg-[rgba(9,13,20,0.8)] p-5 md:p-8 backdrop-blur-md hover:border-landing-cyan/50 hover:bg-[rgba(12,18,28,0.88)] hover:shadow-[0_0_30px_rgba(137,221,255,0.06)]"
          >
            <span className="pointer-events-none absolute end-4 top-2 font-px text-3xl text-landing-cyan/[0.08] transition-all duration-300 group-hover:scale-110 group-hover:text-landing-cyan/20">03</span>
            
            {/* Corner brackets */}
            <span className="absolute -left-px -top-px h-4.5 w-4.5 border-l-2 border-t-2 border-landing-cyan/40 transition-all duration-300 group-hover:h-6 group-hover:w-6 group-hover:border-landing-cyan" />
            <span className="absolute -right-px -bottom-px h-4.5 w-4.5 border-r-2 border-b-2 border-landing-cyan/40 transition-all duration-300 group-hover:h-6 group-hover:w-6 group-hover:border-landing-cyan" />

            <h3 className="mb-2 text-[16px] font-bold uppercase tracking-[0.15em] text-landing-cyan flex items-center gap-1.5 font-tech">
              <span>◈</span> {isArabic ? "سجلّ التحديثات" : "Academic Timeline"}
            </h3>
            <p className="hidden text-[14px] leading-relaxed text-[#cbd5e1] mb-6 font-tech md:block">
              {isArabic
                ? "اطّلع على تحديثات بوابة الجامعة بترتيب حدوثها لتعرف ما تغيّر في موادك ومتى، وتراجع ما فاتك بسهولة."
                : "Turns scattered portal updates into a readable timeline, so the student can see what changed, when it changed, and why it matters."}
            </p>
            <p className="mb-4 font-tech text-[12.5px] leading-snug text-[#cbd5e1] md:hidden">
              {isArabic ? "كل التغييرات مرتّبة حسب وقت حدوثها." : "Every change lands in one readable timeline."}
            </p>
            
            {/* Embedded Timeline Widget */}
            <div className="mt-auto border border-landing-cyan/20 bg-black/55 p-4 md:p-5 font-tech text-[11px] rtl:text-xs md:text-[12px] shadow-[inset_0_1px_12px_rgba(137,221,255,0.05)]">
              <div className="mb-3 flex items-center justify-between text-[10.5px] rtl:text-xs tracking-[0.22em] text-landing-green font-bold uppercase">
                <span><span className="dot dot-g animate-pulse" /> {isArabic ? "// آخر المستجدات" : "// TIMELINE STATUS"}</span>
                <span className="text-landing-green/80 font-bold border border-landing-green/30 px-1 py-px text-[9px] bg-landing-green/[0.02]">{isArabic ? "إحصاءات" : "METRICS"}</span>
              </div>
              <div className="space-y-3 text-landing-muted">
                <div className="flex justify-between items-center border-b border-landing-cyan/[0.06] pb-1.5">
                  <span className="text-[#cbd5e1]">{isArabic ? "مواعيد التسليم خلال ٧ أيام" : "Deadlines (next 7 days)"}</span>
                  <span className="font-bold text-landing-cyan text-[13px]">{isArabic ? "٢" : "2"}</span>
                </div>
                <div className="flex justify-between items-center border-b border-landing-cyan/[0.06] pb-1.5">
                  <span className="text-[#cbd5e1]">{isArabic ? "الاختبارات خلال ٧ أيام" : "Quizzes (next 7 days)"}</span>
                  <span className="font-bold text-landing-cyan text-[13px]">{isArabic ? "١" : "1"}</span>
                </div>
                
                {/* Mini log stream */}
                <div className="pt-2.5 space-y-1.5 text-[10.5px] border-t border-landing-cyan/20 bg-black/30 p-2 -mx-2 mt-2">
                  <div className="truncate rtl:whitespace-normal">
                    <span dir="ltr" className="text-landing-cyan/45 me-1.5 font-semibold">19:21:22</span>
                    <span className="text-landing-green font-bold me-1.5">{isArabic ? "[تم]" : "[OK]"}</span>
                    <span className="text-white font-medium">{isArabic ? <>ظهرت درجة <bdi>CSC301</bdi> وهي <bdi dir="ltr">A-</bdi></> : "CSC301 :: Grade posted: A-"}</span>
                  </div>
                  <div className="truncate rtl:whitespace-normal">
                    <span dir="ltr" className="text-landing-cyan/45 me-1.5 font-semibold">19:21:28</span>
                    <span className="text-landing-green font-bold me-1.5">{isArabic ? "[تم]" : "[OK]"}</span>
                    <span className="text-white font-medium">{isArabic ? "أُرسل التنبيه خلال ٠٫٢ ثانية" : "Alert sent :: 0.2s"}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-1.5">
              {(isArabic ? ["التحديثات", "الفحوصات", "السجلّ"] : ["TIMELINE", "SCANS", "HISTORY"]).map((t) => (
                <span key={t} className="border border-landing-cyan/15 px-2 py-0.5 text-[10px] rtl:text-xs tracking-[0.15em] text-[#b8c2ce] font-tech bg-landing-cyan/[0.02]">{t}</span>
              ))}
            </div>
          </article>

        </div>
      </div>
    </section>
  );
}


