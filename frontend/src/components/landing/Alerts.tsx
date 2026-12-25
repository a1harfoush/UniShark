"use client";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import PlugConnectedIcon from "./ui/plug-connected-icon";
import DisplayCards from "./ui/display-cards";
import { cn } from "@/lib/utils";
import { useLandingLanguage } from "./language";

type ChannelId = "discord" | "telegram" | "email";

export function DiscordIcon({ size = 20, color = "currentColor" }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true" className="inline-block align-middle transition-transform hover:scale-110"
    >
      <path d="M9 7.5c-2 0-3.5 1-4.5 2.5a18.6 18.6 0 0 0-1 8c1.5 1 3 1.5 4.5 1.5.3-.5.7-1 1-1.5-1.5-.5-2.5-1-3-2 .5.3 1 .6 1.5.8 1.5.7 3.5 1.2 5.5 1.2s4-.5 5.5-1.2c.5-.2 1-.5 1.5-.8-.5 1-1.5 1.5-3 2 .3.5.7 1 1 1.5 1.5 0 3-.5 4.5-1.5a18.6 18.6 0 0 0-1-8c-1-1.5-2.5-2.5-4.5-2.5l-.5 1c1.5.5 2.5 1 3.5 2-1-1-2.5-1.8-4.5-2.2-.8-.2-1.7-.3-2.5-.3s-1.7.1-2.5.3c-2 .4-3.5 1.2-4.5 2.2 1-1 2-1.5 3.5-2l-.5-1z" />
      <circle cx="9.5" cy="12.5" r="1.5" fill="currentColor" stroke="none" />
      <circle cx="14.5" cy="12.5" r="1.5" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function TelegramIcon({ size = 20, color = "currentColor" }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true" className="inline-block align-middle transition-transform hover:scale-110"
    >
      <line x1="22" y1="2" x2="11" y2="13" />
      <polygon points="22 2 15 22 11 13 2 9 22 2" />
    </svg>
  );
}

export function EmailIcon({ size = 20, color = "currentColor" }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true" className="inline-block align-middle transition-transform hover:scale-110"
    >
      <rect x="2" y="4" width="20" height="16" rx="2" />
      <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
    </svg>
  );
}

const CHANNELS = [
  {
    id: "discord", Icon: DiscordIcon, color: "#7289da", textColor: "text-[#7289da]",
    en: {
      label: "DISCORD",
      blurb: "Rich alerts for students who already use Discord as a command center. Best for detailed embeds and grouped updates.",
      shortBlurb: "Detailed alerts where students already chat.",
      title: "Discord Bot",
      description: "🚨 Absence Warning: Scraper agent detected 4/6 allowed absences in Calculus III.",
      date: "Today",
    },
    ar: {
      label: "ديسكورد",
      blurb: "تابع تحديثات موادك في ديسكورد. يجمع البوت التنبيهات المتعلقة بكل مادة مع تفاصيلها داخل القناة التي تختارها.",
      shortBlurb: "تنبيهات مفصّلة في قناة ديسكورد التي تختارها.",
      title: "بوت ديسكورد",
      description: "🚨 غبت ٤ مرات في مادة التفاضل والتكامل ٣ من أصل ٦ مرات مسموح بها.",
      date: "اليوم",
    },
  },
  {
    id: "telegram", Icon: TelegramIcon, color: "#26A5E4", textColor: "text-[#26A5E4]",
    en: {
      label: "TELEGRAM",
      blurb: "Fast mobile-first alerts for urgent academic changes like absence risk, registration windows, or deadline shifts.",
      shortBlurb: "Fast mobile pings for urgent changes.",
      title: "Telegram Alert",
      description: "✅ New Grade Released! Database Systems (DB-301) posted: A+ (98/100).",
      date: null,
    },
    ar: {
      label: "تيليجرام",
      blurb: "يصلك تنبيه على هاتفك عند اقترابك من حد الغياب، أو فتح باب التسجيل، أو تغيير موعد التسليم.",
      shortBlurb: "تنبيهات سريعة على هاتفك للتغييرات العاجلة.",
      title: "تنبيه تيليجرام",
      description: "✅ ظهرت نتيجتك في نظم قواعد البيانات (DB-301). حصلت على ٩٨ من ١٠٠ بتقدير \u2066A+\u2069.",
      date: null,
    },
  },
  {
    id: "email", Icon: EmailIcon, color: "#ffb020", textColor: "text-[#ffb020]",
    en: {
      label: "EMAIL",
      blurb: "Cleaner summaries for updates that do not need instant action but should still be archived.",
      shortBlurb: "Weekly summaries students can archive.",
      title: "Email Summary",
      description: "📧 Weekly Compliance Digest: SE score is 92%, attendance record is unchanged.",
      date: "Weekly",
    },
    ar: {
      label: "البريد الإلكتروني",
      blurb: "احتفظ بملخّص التحديثات التي لا تحتاج إلى ردّ فوري في بريدك الإلكتروني وارجع إليه في أي وقت.",
      shortBlurb: "ملخّصات أسبوعية يمكنك الرجوع إليها لاحقًا.",
      title: "ملخّص البريد الإلكتروني",
      description: "📧 ملخّص الأسبوع. درجتك في هندسة البرمجيات ٩٢٪، ولا تغيير في سجلّ الحضور.",
      date: "أسبوعيًا",
    },
  },
] as const;

const FLOW = [
  { k: "01", en: ["DETECTED", "DULMS snapshot"], ar: ["الرصد", "بيانات DULMS"] },
  { k: "02", en: ["COMPARED", "Redis diff"], ar: ["المقارنة", "تحديد التغيير"] },
  { k: "03", en: ["STRUCTURED", "Event builder"], ar: ["الإعداد", "صياغة التنبيه"] },
  { k: "04", en: ["DELIVERED", "Dispatch layer"], ar: ["الإرسال", "قناتك المفضّلة"] },
] as const;

function useClock() {
  const [t, setT] = useState("18:42");
  useEffect(() => {
    const upd = () => {
      const d = new Date();
      setT(`${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`);
    };
    upd();
    const id = window.setInterval(upd, 30000);
    return () => window.clearInterval(id);
  }, []);
  return t;
}

export default function Alerts() {
  const { isArabic } = useLandingLanguage();
  const lang = isArabic ? "ar" : "en";
  const time = useClock();
  const [active, setActive] = useState<ChannelId>("discord");
  const [auto, setAuto] = useState(true);
  const timer = useRef<number>(0);

  // auto-cycle channels until the user interacts
  useEffect(() => {
    if (!auto) return;
    timer.current = window.setInterval(() => {
      setActive((prev) => {
        const idx = CHANNELS.findIndex((c) => c.id === prev);
        return CHANNELS[(idx + 1) % CHANNELS.length].id;
      });
    }, 3500);
    return () => window.clearInterval(timer.current);
  }, [auto]);

  const activeIdx = CHANNELS.findIndex((channel) => channel.id === active);
  const activeChannel = CHANNELS[activeIdx];
  const displayCardsData = CHANNELS.map(({ id, Icon, color, textColor, ...copy }, index) => {
    const position = id === active ? 2 : index === (activeIdx + 1) % CHANNELS.length ? 1 : 0;
    const { title, description, date } = copy[lang];

    return {
      icon: <Icon size={16} color={color} />,
      title,
      description,
      date: date ?? time,
      iconClassName: textColor,
      titleClassName: textColor,
      className: cn(
        "[grid-area:stack] transition-all duration-700 select-none",
        "rtl:after:right-auto rtl:after:-left-1 rtl:after:bg-gradient-to-r rtl:[&>p]:pr-0 rtl:[&>p]:pl-8",
        position === 2 && "max-sm:translate-x-0 max-sm:translate-y-8 sm:translate-x-12 sm:rtl:-translate-x-12 sm:translate-y-12 sm:hover:translate-y-[-12px] z-30 scale-100 grayscale-0 border-landing-cyan/40 bg-[#03060a]/95 hover:border-landing-cyan/60 cursor-pointer shadow-[0_12px_40px_rgba(0,0,0,.45)]",
        position === 1 && "max-sm:translate-x-0 max-sm:translate-y-4 sm:translate-x-0 sm:translate-y-6 sm:hover:translate-y-[-18px] z-20 scale-95 grayscale-[50%] opacity-85 border-landing-cyan/15 bg-[#03060a]/75 cursor-pointer hover:border-landing-cyan/30 hover:grayscale-[20%] hover:opacity-95 shadow-[0_8px_30px_rgba(0,0,0,.3)]",
        position === 0 && "max-sm:translate-x-0 max-sm:translate-y-0 sm:-translate-x-12 sm:rtl:translate-x-12 sm:translate-y-0 sm:hover:translate-y-[-24px] z-10 scale-90 grayscale-[80%] opacity-65 border-landing-cyan/10 bg-[#03060a]/55 cursor-pointer hover:border-landing-cyan/25 hover:grayscale-[40%] hover:opacity-85 shadow-[0_4px_20px_rgba(0,0,0,.2)]"
      ),
    };
  });

  return (
    <section
      id="alerts"
      className="relative flex min-h-screen items-center overflow-hidden py-20 md:py-12"
    >
      <div className="grid-bg pointer-events-none absolute inset-0" />
      <div className="pointer-events-none absolute end-[28%] top-1/2 h-[560px] w-[560px] -translate-y-1/2 [background:radial-gradient(circle,rgba(137,221,255,.06),transparent_60%)]" />

      <div className="relative z-10 mx-auto grid w-full max-w-[1200px] grid-cols-1 items-center gap-12 px-6 lg:grid-cols-[1fr_520px]">
        
        {/* Headline and alert flow */}
        <div
          className="flex flex-col justify-center"
        >
          <div className="flex items-center gap-2 text-[11px] md:text-[13px] font-bold uppercase tracking-[0.22em] md:tracking-[0.4em] text-landing-cyan/60">
            <span>{"//"}</span> <PlugConnectedIcon size={18} className="text-landing-cyan cursor-default" /> <span>{isArabic ? "تنبيهات بكل التفاصيل" : "ALERTS WITH CONTEXT"}</span>
          </div>
          <h2 className="mt-3 font-px text-[clamp(36px,5.5vw,64px)] leading-[0.95] text-landing-bright">
            {isArabic ? "ما الذي تغيّر؟" : "What changed?"}<br />
            <em className="not-italic text-landing-cyan">{isArabic ? "كل تنبيه يوضّح لك التفاصيل." : "See it in the alert."}</em>
          </h2>
          <p className="mt-4 max-w-xl text-[14px] leading-relaxed tracking-wide text-[#b8c2ce] font-tech">
            <span className="md:hidden">{isArabic ? "اعرف ما تغيّر، وفي أي مادة، وهل عليك التصرّف الآن." : "Each alert says what changed, where it changed, and whether to act now."}</span>
            <span className="hidden md:inline">
              {isArabic
                ? "يذكر كل تنبيه اسم المادة وما تغيّر فيها، ويعرض الدرجة أو الموعد الجديد لتعرف إن كان عليك التصرّف الآن."
                : "Each alert names the course and shows what changed, such as a revised deadline or a new grade, so you can decide what to do next."}
            </span>
          </p>

          {/* dispatch flow */}
          <div className="mt-8 max-w-lg">
            <div className="mb-2 text-[11px] tracking-[0.2em] text-landing-cyan/40 uppercase">{isArabic ? "// ⚙ كيف يصلك التنبيه؟" : "// ⚙ DISPATCH PATH"}</div>
            <div className="relative flex items-stretch justify-between gap-2">
              {/* traveling packet line */}
              <div className="pointer-events-none absolute left-2 right-2 top-1/2 h-px -translate-y-1/2 bg-landing-cyan/15">
                <span className="packet rtl:[animation-direction:reverse] absolute top-1/2 h-1.5 w-1.5 -translate-y-1/2 rounded-full bg-landing-green shadow-[0_0_8px_var(--green)]" />
              </div>
              {FLOW.map((f) => (
                <div
                  key={f.k}
                  className="relative z-10 flex-1 border border-landing-cyan/15 bg-[rgba(7,9,13,.85)] px-2 py-2.5 text-center backdrop-blur-sm transition-colors hover:border-landing-cyan/40"
                >
                  <div className="font-px text-[15px] leading-none text-landing-cyan">{f.k}</div>
                  <div className="mt-1 text-[9px] rtl:text-xs font-bold tracking-[0.1em] text-landing-bright uppercase font-tech">{f[lang][0]}</div>
                  <div className="hidden text-[9px] rtl:text-xs text-landing-muted font-tech sm:block">{f[lang][1]}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Microcopy disclaimer */}
          <div className="mt-8 border-t border-landing-cyan/10 pt-4 text-[12.5px] md:text-[13px] leading-relaxed text-landing-muted font-tech max-w-lg">
            <span className="text-landing-cyan/50 font-bold uppercase tracking-wider me-1.5">{isArabic ? "// ⚖ مثال" : "// ⚖ DECISION METRIC"}</span>
            {isArabic
              ? "إذا تغيّر موعد اختبار، تعرف من التنبيه اسم المادة والموعد الجديد والوقت المتبقي."
              : "A good notification should answer three questions fast: what changed, where it changed, and whether I need to act now."}
          </div>
        </div>

        {/* Live preview and channel selectors */}
        <div
          className="flex flex-col gap-4 w-full"
        >
          
          {/* channel selector tabs */}
          <div role="tablist" aria-label={isArabic ? "قنوات التنبيه" : "Alert channels"} className="flex flex-wrap gap-2">
            {CHANNELS.map((c, index) => {
              const on = c.id === active;
              const select = () => {
                setAuto(false);
                setActive(c.id);
              };
              return (
                <button
                  key={c.id}
                  type="button"
                  id={`alert-tab-${c.id}`}
                  role="tab"
                  aria-controls="alert-preview"
                  aria-selected={on}
                  tabIndex={on ? 0 : -1}
                  onMouseEnter={select}
                  onFocus={select}
                  onClick={select}
                  onKeyDown={(event) => {
                    const forward = isArabic ? "ArrowLeft" : "ArrowRight";
                    const backward = isArabic ? "ArrowRight" : "ArrowLeft";
                    let next;
                    if (event.key === forward) next = (index + 1) % CHANNELS.length;
                    else if (event.key === backward) next = (index + CHANNELS.length - 1) % CHANNELS.length;
                    else if (event.key === "Home") next = 0;
                    else if (event.key === "End") next = CHANNELS.length - 1;
                    else return;
                    event.preventDefault();
                    document.getElementById(`alert-tab-${CHANNELS[next].id}`)?.focus();
                  }}
                  className={`chan-tab flex items-center gap-2 border px-3 py-2 md:px-3.5 text-[11px] md:text-[12px] font-bold tracking-[0.12em] md:tracking-[0.14em] cursor-pointer transition-all ${
                    on ? "active border-transparent" : "border-landing-cyan/15 text-landing-muted hover:text-landing-soft hover:border-landing-cyan/30"
                  }`}
                  style={
                    {
                      "--chan-color": c.color,
                      ...(on ? { color: c.color, background: `${c.color}1a` } : {}),
                    } as CSSProperties
                  }
                >
                  <c.Icon size={20} color={on ? c.color : "#8d95aa"} />
                  {c[lang].label}
                </button>
              );
            })}
          </div>
          
          {/* Active channel description blurb */}
          <div id="alert-preview" role="tabpanel" aria-labelledby={`alert-tab-${active}`} className="text-[12.5px] md:text-[13px] text-landing-soft font-tech leading-relaxed bg-black/20 p-3.5 border border-landing-cyan/10 min-h-[56px] md:min-h-[64px] flex items-start">
            <span className="me-2 mt-0.5 inline-block shrink-0">
              <activeChannel.Icon size={20} color={activeChannel.color} />
            </span>{" "}
            <span className="md:hidden">{activeChannel[lang].shortBlurb}</span>
            <span className="hidden md:inline">{activeChannel[lang].blurb}</span>
          </div>

          {/* Stacked alert preview cards */}
          <div className="flex justify-center items-center py-2 w-full">
            <div className="w-full max-w-[520px] min-h-[15rem] py-4 sm:h-[240px] sm:py-0 relative flex justify-center items-center select-none">
              <DisplayCards cards={displayCardsData} />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}


