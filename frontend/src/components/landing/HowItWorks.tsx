"use client";
import { Clock, Globe as GlobeIcon, Database, GitCompare, Terminal, Send } from "lucide-react";
import { useLandingLanguage } from "./language";
import dynamic from "next/dynamic";

const Globe = dynamic(() => import("./Globe"), { ssr: false });
const WebGLShader = dynamic(() => import("./ui/webgl-shader").then((module) => module.WebGLShader), { ssr: false });

function getSteps(isArabic: boolean) {
  return [
    {
      num: "01",
      label: isArabic ? "جدولة الفحص" : "Scheduler",
      sub: isArabic ? "مواعيد تختارها" : "Celery schedules",
      short: "Enable automatic scans in Settings.",
      desc: isArabic ? "فعّل الفحص التلقائي وحدّد عدد الساعات بين كل فحص والذي يليه. يمكنك أيضًا بدء فحص يدوي في أي وقت." : "Choose a scan interval in Settings to enable scheduled checks. Manual scans are available at any time.",
      icon: Clock,
    },
    {
      num: "02",
      label: isArabic ? "الدخول إلى البوابة" : "Portal Adapter",
      sub: isArabic ? "قراءة صفحات المقررات" : "Selenium automation",
      short: "The portal is opened safely.",
      desc: isArabic ? "يفتح UniShark بوابة الجامعة باستخدام بيانات دخولك ويقرأ صفحات المقررات التي تتابعها." : "Selenium handles the university portal flow, including login, tracked pages, and layout-specific extraction logic.",
      icon: GlobeIcon,
    },
    {
      num: "03",
      label: isArabic ? "حفظ البيانات" : "Snapshot Store",
      sub: isArabic ? "سجلّ الفحوصات" : "Structured snapshots",
      short: "Important data is saved.",
      desc: isArabic ? "تُحفظ بيانات الفحص، مثل مواعيد التسليم والدرجات، بحيث يمكنك مراجعتها لاحقًا." : "Each scan creates a structured snapshot of the important academic data instead of relying on raw page text.",
      icon: Database,
    },
    {
      num: "04",
      label: isArabic ? "مقارنة النتائج" : "Diff Engine",
      sub: isArabic ? "ما الذي تغيّر؟" : "Compare snapshots",
      short: "Only real changes pass.",
      desc: isArabic ? "يقارن النظام بيانات الفحص الحالي بآخر فحص ناجح لتمييز التغييرات الجديدة." : "UniShark compares the latest snapshot with the last successful scan to find changes.",
      icon: GitCompare,
    },
    {
      num: "05",
      label: isArabic ? "تصنيف التغييرات" : "Event Builder",
      sub: isArabic ? "المادة ونوع التحديث" : "Change classification",
      short: "Updates become clear events.",
      desc: isArabic ? "يربط النظام كل تغيير بمادته، سواء كان واجبًا جديدًا أو غيابًا أو درجة ظهرت للتو." : "Detected changes are converted into clear events: course, update type, old value, new value, timestamp, and urgency.",
      icon: Terminal,
    },
    {
      num: "06",
      label: isArabic ? "إرسال التنبيهات" : "Dispatch Layer",
      sub: isArabic ? "اختر طريقة التواصل" : "Routing dispatch",
      short: "Alerts reach the student.",
      desc: isArabic ? "تظهر النتائج في لوحة المتابعة، وتصلك التنبيهات عبر تيليجرام أو ديسكورد أو البريد الإلكتروني حسب إعداداتك." : "Events are sent to the dashboard and routed to Discord, Telegram, or email depending on the user’s settings.",
      icon: Send,
    },
  ];
}

const STACK = ["FastAPI", "Celery", "Redis", "Selenium", "Supabase", "Clerk", "Discord / Telegram / Email"];

export default function HowItWorks() {
  const { isArabic } = useLandingLanguage();
  const steps = getSteps(isArabic);
  return (
    <section
      id="how"
      className="relative overflow-hidden min-h-screen flex items-center py-20 [background:linear-gradient(180deg,#07090d_0%,#040a12_50%,#07090d_100%)]"
    >
      <div className="grid-bg pointer-events-none absolute inset-0" />

      {/* WebGL Shader Background Overlay */}
      <div className="absolute inset-0 z-0 opacity-20 pointer-events-none">
        <WebGLShader />
      </div>

      {/* Background Globe Overlay: Large, visible, and aligned to the absolute right */}
      <div className="absolute end-[-220px] md:end-[-180px] lg:end-[-80px] top-1/2 -translate-y-1/2 z-0 opacity-30 md:opacity-40 pointer-events-none w-[560px] h-[560px] md:w-[650px] md:h-[650px] lg:w-[800px] lg:h-[800px] flex items-center justify-center">
        <div className="absolute inset-0 flex items-center justify-center">
          <Globe />
        </div>
      </div>

      <div className="relative z-10 mx-auto w-full max-w-[1240px] px-6 py-4">
        
        {/* Header content spanning full width */}
        <div
          className="max-w-4xl"
        >
          <div className="text-[11px] md:text-[12px] font-bold tracking-[0.22em] md:tracking-[0.4em] text-landing-cyan/60 uppercase">{isArabic ? "// من البوابة إليك" : "// FROM PORTAL CHANGE TO STUDENT SIGNAL"}</div>
          <h2 className="mt-2 font-px text-[clamp(36px,5vw,56px)] leading-[0.95] text-landing-bright">
            {isArabic ? "كيف يصلك " : "How a portal update "}<em className="not-italic text-landing-cyan">{isArabic ? "التنبيه؟" : "reaches you"}</em>
          </h2>
          <p className="mt-4 max-w-2xl text-[14px] leading-relaxed tracking-wide text-[#b8c2ce] font-tech">
            {isArabic ? "يقرأ UniShark بيانات البوابة، ويقارنها بآخر فحص، ثم يرسل لك التغييرات التي تهمّك." : "UniShark checks your portal, compares the results with your last scan, and sends the changes to your dashboard and chosen alert channels."}
          </p>
        </div>

        {/* Steps in 3-column card grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mt-10">
          {steps.map((s) => (
            <div
              key={s.num}
              className="relative flex flex-col justify-between border border-landing-cyan/15 bg-[rgba(9,12,18,0.42)] hover:border-landing-cyan/40 hover:bg-[rgba(12,16,24,0.58)] p-5 md:p-6 backdrop-blur-sm transition-all shadow-[0_4px_30px_rgba(0,0,0,0.4)] group"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="relative z-[1] flex h-[38px] w-[38px] items-center justify-center border border-landing-cyan/60 bg-landing-cyan/[0.06] text-landing-cyan shadow-[0_0_18px_rgba(137,221,255,.12)]">
                  <s.icon size={18} />
                </div>
                <span className="font-tech text-[11px] text-landing-cyan/40 font-bold">{isArabic ? "// الخطوة " : "// STEP "}{s.num}</span>
              </div>
              <div>
                <h3 className="font-px text-[21px] tracking-[0.04em] text-landing-bright transition-colors group-hover:text-landing-cyan">
                  {s.label}
                </h3>
                <div className="mt-0.5 text-[11px] tracking-[0.12em] text-landing-muted uppercase font-tech">{s.sub}</div>
                <p className="mt-3 hidden text-[13.5px] leading-relaxed tracking-wide text-[#b8c2ce] font-tech md:block">
                  {s.desc}
                </p>
                <p className="mt-3 font-tech text-[12.5px] leading-snug text-[#b8c2ce] md:hidden">
                  {isArabic ? s.desc : s.short}
                </p>
              </div>
            </div>
          ))}
        </div>

        {/* Stack Strip */}
        <div
          className="mt-8 max-w-full border border-landing-cyan/10 bg-[rgba(7,9,13,.6)] p-4 text-[12px] md:text-[13.5px] backdrop-blur-sm font-tech"
        >
          <div className="mb-2 tracking-[0.2em] text-landing-cyan/40 uppercase">{isArabic ? "// التقنيات المستخدمة" : "// STACK STRIP"}</div>
          <div className="flex flex-wrap items-center">
            {STACK.map((t, i) => (
              <span key={t} className="flex items-center">
                <span className="px-2 py-0.5 text-[13.5px] tracking-[0.08em] text-landing-bright">{isArabic && i === STACK.length - 1 ? "ديسكورد / تيليجرام / البريد الإلكتروني" : t}</span>
                {i < STACK.length - 1 && <span className="px-1 text-landing-cyan/25">{isArabic ? "←" : "→"}</span>}
              </span>
            ))}
          </div>
        </div>

        {/* Bottom column: Technical note footer */}
        <div
          className="border-t border-landing-cyan/10 pt-6 mt-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 text-start"
        >
          <div className="font-tech text-[12.5px] md:text-[13.5px] leading-relaxed text-landing-muted/80 max-w-3xl">
            <span className="text-landing-cyan/40 font-bold uppercase tracking-wider me-1.5">{isArabic ? "// ملاحظة تقنية" : "// TECHNICAL NOTE"}</span>
            {isArabic ? "يمكن تكييف النظام مع بوابات جامعية أخرى بتعديل الجزء المسؤول عن قراءة صفحات البوابة." : "The system can support other universities by adapting the part that reads the portal."}
            <span className="hidden md:inline">Originally built for DULMS in 2026. The implementation is portal-specific, but the architecture is adaptable: replace the portal adapter, keep the monitoring pipeline.</span>
          </div>
          <div className="shrink-0 border border-landing-cyan/15 bg-[rgba(7,9,13,.6)] px-3 py-1 text-[11px] tracking-[0.12em] text-landing-cyan/60 backdrop-blur-sm font-tech uppercase">
            <span className="dot dot-g mr-1.5" /> {isArabic ? "يدعم التكييف مع بوابات أخرى" : "ADAPTABLE · PORTAL AGENT"}
          </div>
        </div>

      </div>
    </section>
  );
}


