import LandingExperience from "@/components/landing/LandingExperience";
import { landingAlternates } from "./landing-metadata";

export const metadata = { alternates: landingAlternates("en") };

export default function LandingPage() {
  return <LandingExperience />;
}
