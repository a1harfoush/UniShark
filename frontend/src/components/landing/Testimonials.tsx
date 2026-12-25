"use client";

import { useEffect, useRef, useState } from "react";
import { AlarmClock, ArrowLeft, ArrowRight, BookOpenCheck, CalendarCheck2, ClipboardCheck, RotateCcw } from "lucide-react";
import TestimonialButton from "@/components/ui/TestimonialButton";
import { useLandingLanguage } from "./language";

const filters = ["all", "attendance", "deadlines", "grades"] as const;
const labels = {
  en: {
    all: "All", attendance: "Attendance", deadlines: "Deadlines", grades: "Grades",
    steps: ["Alert", "Action", "Outcome"],
  },
  ar: {
    all: "الكل", attendance: "الغياب", deadlines: "المواعيد", grades: "الدرجات",
    steps: ["التنبيه", "التصرف", "النتيجة"],
  },
};

const stories = [
  {
    id: "01", category: "attendance", icon: CalendarCheck2, color: "text-landing-yellow",
    en: {
      course: "Database Systems",
      title: "One absence from the limit",
      steps: [
        "An attendance alert put a student at five absences in Database Systems. A sixth would cost them a place in the final.",
        "The student checked the attendance record and changed their commute to make the remaining labs.",
        "They attended every remaining lab and stayed eligible for the final exam.",
      ],
    },
    ar: {
      course: "نظم قواعد البيانات",
      title: "غياب واحد قبل الحرمان",
      steps: [
        "تلقّى الطالب تنبيهًا بالغياب الخامس في مادة نظم قواعد البيانات. الغياب السادس كان سيحرمه من دخول الامتحان النهائي.",
        "راجع الطالب سجل الحضور وغيّر موعد خروجه من البيت ليلحق بحصص المعمل المتبقية.",
        "حضر كل حصص المعمل المتبقية واحتفظ بحقه في دخول الامتحان النهائي.",
      ],
    },
  },
  {
    id: "02", category: "deadlines", icon: AlarmClock, color: "text-landing-cyan",
    en: {
      course: "Algorithms",
      title: "A quiz moved to midnight",
      steps: [
        "A Telegram alert showed that the Algorithms quiz deadline had moved from tomorrow evening to midnight tonight.",
        "Back home, the student checked the new time in DULMS and started the quiz right away.",
        "They submitted their answers before the new deadline.",
      ],
    },
    ar: {
      course: "الخوارزميات",
      title: "تغيّر موعد الاختبار إلى الليلة",
      steps: [
        "وصل تنبيه على تيليجرام بتغيير موعد إغلاق اختبار الخوارزميات من مساء الغد إلى منتصف هذه الليلة.",
        "بمجرد وصول الطالب إلى البيت، تأكد من الموعد الجديد على منصة الجامعة وبدأ الاختبار.",
        "أرسل إجاباته قبل إغلاق الاختبار في موعده الجديد.",
      ],
    },
  },
  {
    id: "03", category: "grades", icon: ClipboardCheck, color: "text-landing-green",
    en: {
      course: "Networks",
      title: "Two on screen, eight on paper",
      steps: [
        "A grade alert showed 2/10 for a Networks lab. The student still had the marked worksheet showing 8/10.",
        "They brought the worksheet and the DULMS entry to their teaching assistant during office hours.",
        "The teaching assistant checked both records and corrected the mark before grades closed.",
      ],
    },
    ar: {
      course: "الشبكات",
      title: "درجتان على المنصة وثمانٍ على الورقة",
      steps: [
        "أظهر التنبيه أن درجة الطالب في معمل الشبكات درجتان من عشر، بينما كانت درجته على الورقة ثماني درجات.",
        "ذهب الطالب إلى المعيد في الساعات المكتبية ليريه الورقة والدرجة المسجّلة على المنصة.",
        "راجع المعيد الدرجتين وصحّح الدرجة المسجلة قبل إغلاق باب التعديل.",
      ],
    },
  },
  {
    id: "04", category: "deadlines", icon: BookOpenCheck, color: "text-landing-cyan",
    en: {
      course: "Course registration",
      title: "A seat before registration closed",
      steps: [
        "A registration alert showed an open group for a required course and the time left to enroll.",
        "The student checked their timetable for clashes and picked the available group in DULMS.",
        "They confirmed their place before registration closed.",
      ],
    },
    ar: {
      course: "تسجيل المقررات",
      title: "مقعد قبل إغلاق التسجيل",
      steps: [
        "أظهر تنبيه التسجيل وجود مكان شاغر في مجموعة لمادة إجبارية والوقت المتبقي للتسجيل.",
        "راجع الطالب جدوله للتأكد من عدم تعارض المواعيد، ثم اختار المجموعة المتاحة على منصة الجامعة.",
        "أكّد تسجيله في المادة قبل انتهاء المهلة.",
      ],
    },
  },
] as const;

function StoryCard({ story, wide }: { story: (typeof stories)[number]; wide: boolean }) {
  const { isArabic } = useLandingLanguage();
  const language = isArabic ? "ar" : "en";
  const text = story[language];
  const { icon: Icon } = story;
  const [step, setStep] = useState(0);
  const last = step === text.steps.length - 1;
  const headingId = `story-${story.id}`;

  return (
    <article
      aria-labelledby={headingId}
      className={`panel grid min-w-0 snap-start gap-5 overflow-hidden p-5 last:snap-end sm:p-6 ${wide ? "sm:grid-cols-[2fr_3fr] sm:items-center" : "grid-rows-[auto_1fr]"}`}
    >
      <div>
        <div className={`flex items-center gap-3 ${story.color}`}>
          <span aria-hidden="true" className="relative grid size-10 shrink-0 place-items-center rounded-full border border-current before:absolute before:-inset-1.5 before:rounded-full before:border before:border-current before:opacity-20">
            <Icon size={19} />
          </span>
          <div className="min-w-0">
            <p className="text-xs uppercase tracking-widest">{labels[language][story.category]}</p>
            <p className="text-sm text-landing-soft">{text.course}</p>
          </div>
          <span aria-hidden="true" className="ms-auto self-start font-px text-xl text-landing-muted"><bdi dir="ltr">/{story.id}</bdi></span>
        </div>
        <h3 id={headingId} className="mt-6 min-h-[2em] font-px text-[1.8rem] leading-none text-landing-bright rtl:min-h-[2.9em] rtl:text-[1.35rem]">{text.title}</h3>
      </div>
      <div className="flex min-w-0 flex-col gap-5">
        <p aria-live="polite" aria-atomic="true" className="min-h-24 flex-1 text-[15px] leading-relaxed text-landing-soft">
          {text.steps[step]}
        </p>
        <div className="flex items-center gap-2">
          <div role="group" aria-label={isArabic ? "مراحل القصة" : "Story steps"} className="grid flex-1 grid-cols-3 gap-1">
            {labels[language].steps.map((label, index) => (
              <button
                key={label}
                type="button"
                aria-pressed={step === index}
                onClick={() => setStep(index)}
                className="min-h-11 border-t-2 border-landing-cyan/15 text-xs text-landing-soft hover:text-landing-cyan aria-pressed:border-landing-cyan aria-pressed:bg-gradient-to-b aria-pressed:from-landing-cyan/10 aria-pressed:text-landing-cyan"
              >
                {label}
              </button>
            ))}
          </div>
          <button
            type="button"
            aria-label={last ? (isArabic ? "إعادة القصة" : "Replay story") : (isArabic ? "المرحلة التالية" : "Next step")}
            onClick={() => setStep((step + 1) % text.steps.length)}
            className="grid size-11 place-items-center border border-landing-cyan/20 text-landing-cyan hover:border-landing-cyan"
          >
            {last ? <RotateCcw size={16} aria-hidden="true" /> : <ArrowRight size={18} aria-hidden="true" className="rtl:rotate-180" />}
          </button>
        </div>
      </div>
    </article>
  );
}

const arrowClass = "grid size-11 place-items-center border border-landing-cyan/30 text-landing-cyan enabled:hover:bg-landing-cyan/10 disabled:opacity-30";

export default function Testimonials() {
  const { isArabic } = useLandingLanguage();
  const [filter, setFilter] = useState<(typeof filters)[number]>("all");
  const visible = stories.filter((story) => filter === "all" || story.category === filter);
  const track = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: true, end: true });

  useEffect(() => {
    const rail = track.current;
    if (!rail) return;
    const update = () => {
      const offset = Math.abs(rail.scrollLeft);
      const start = offset < 1;
      const end = offset + rail.clientWidth >= rail.scrollWidth - 1;
      setEdges((previous) => previous.start === start && previous.end === end ? previous : { start, end });
    };
    update();
    const resize = new ResizeObserver(update);
    resize.observe(rail);
    resize.observe(rail.children[0]);
    rail.addEventListener("scroll", update, { passive: true });
    return () => {
      resize.disconnect();
      rail.removeEventListener("scroll", update);
    };
  }, [filter, isArabic]);

  function move(direction: number) {
    const rail = track.current;
    if (!rail || rail.children.length < 2) return;
    const distance = rail.children[1].getBoundingClientRect().left - rail.children[0].getBoundingClientRect().left;
    rail.scrollBy({ left: direction * distance });
  }

  return (
    <section id="reports" aria-labelledby="reports-heading" dir={isArabic ? "rtl" : "ltr"} className="relative scroll-mt-8 border-t border-landing-cyan/15 font-tech">
      <div className="grid-bg pointer-events-none absolute inset-0" aria-hidden="true" />
      <div className="relative mx-auto max-w-[1240px] px-5 py-12 sm:px-8 md:px-12 md:py-16">
        <p className="text-xs tracking-[0.18em] text-landing-cyan">{isArabic ? "// جامعة الدلتا" : "// DELTA UNIVERSITY"}</p>
        <div className="mt-2 flex items-center justify-between gap-3">
          <h2 id="reports-heading" className="font-px text-[clamp(36px,5vw,56px)] leading-none text-landing-bright">
            {isArabic ? "تجارب الطلاب" : "Student stories"}
          </h2>
          {!(edges.start && edges.end) && (
            <div className="flex shrink-0 gap-2">
              <button type="button" aria-label={isArabic ? "القصة السابقة" : "Previous story"} aria-controls="story-track" className={arrowClass} disabled={edges.start} onClick={() => move(-1)}>
                <ArrowLeft size={20} aria-hidden="true" className="rtl:rotate-180" />
              </button>
              <button type="button" aria-label={isArabic ? "القصة التالية" : "Next story"} aria-controls="story-track" className={arrowClass} disabled={edges.end} onClick={() => move(1)}>
                <ArrowRight size={20} aria-hidden="true" className="rtl:rotate-180" />
              </button>
            </div>
          )}
        </div>
        <p className="mt-3 text-sm text-landing-soft">
          {isArabic ? "أمثلة توضيحية لما قد يحدث بعد وصول التنبيه، من أول خطوة إلى النتيجة." : "Illustrative examples of how students can act on an alert, step by step."}
        </p>
        <div className="my-6 flex flex-wrap gap-2" role="group" aria-label={isArabic ? "تصفية القصص" : "Filter stories"}>
          {filters.map((category) => (
            <button key={category} type="button" aria-pressed={filter === category} onClick={() => setFilter(category)}
              className="min-h-10 border border-landing-cyan/25 px-2 text-[13px] text-landing-soft hover:text-landing-cyan aria-pressed:border-landing-cyan aria-pressed:bg-landing-cyan/10 aria-pressed:text-landing-cyan sm:px-4">
              {labels[isArabic ? "ar" : "en"][category]}
            </button>
          ))}
        </div>
        <div
          key={filter}
          ref={track}
          id="story-track"
          role="group"
          aria-labelledby="reports-heading"
          tabIndex={edges.start && edges.end ? -1 : 0}
          onKeyDown={(event) => {
            if (event.target !== event.currentTarget || (event.key !== "ArrowRight" && event.key !== "ArrowLeft")) return;
            event.preventDefault();
            move((event.key === "ArrowRight") !== isArabic ? 1 : -1);
          }}
          className={`grid snap-x snap-mandatory grid-flow-col gap-4 overflow-x-auto overscroll-x-contain motion-safe:scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${
            visible.length === 1 ? "auto-cols-[100%]" : "auto-cols-[92%] sm:auto-cols-[calc((100%-1rem)/2)]"
          } ${visible.length > 2 ? "lg:auto-cols-[calc((100%-2rem)/3)]" : ""}`}
        >
          {visible.map((story) => <StoryCard key={story.id} story={story} wide={visible.length === 1} />)}
        </div>
        <TestimonialButton
          className="btn-secondary mt-7"
          label={isArabic ? "شاركنا تجربتك" : "Share your story"}
          loadingLabel={isArabic ? "جارٍ فتح النموذج…" : "Opening form…"}
        />
      </div>
    </section>
  );
}
