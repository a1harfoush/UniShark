import type { Metadata } from "next";
import { Cairo } from "next/font/google";
import LandingExperience from "@/components/landing/LandingExperience";
import { landingAlternates } from "../landing-metadata";

const cairo = Cairo({ subsets: ["arabic"], display: "swap", variable: "--font-cairo" });

export const metadata: Metadata = {
  title: "UniShark | تابع بوابة جامعة الدلتا",
  description: "تابع مواعيد التسليم والاختبارات والغياب والدرجات والتسجيل على بوابة DULMS، واختر كيف تصلك التنبيهات.",
  alternates: landingAlternates("ar"),
  openGraph: {
    title: "UniShark | تابع بوابة جامعة الدلتا",
    description: "كل جديد في دراستك على بوابة DULMS في مكان واحد.",
    locale: "ar_EG",
  },
};

export default function ArabicLandingPage() {
  return <div className={cairo.variable}><LandingExperience isArabic /></div>;
}
