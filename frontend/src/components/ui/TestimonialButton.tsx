"use client";

import { useState, type MouseEvent } from "react";

const formId = "3X6NE4";
const formUrl = `https://tally.so/r/${formId}`;

type TallyWindow = Window & { Tally?: { openPopup: (id: string) => void } };
let tallyScript: Promise<void> | undefined;

function loadTally() {
  if (!tallyScript) {
    tallyScript = new Promise<void>((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://tally.so/widgets/embed.js";
      script.async = true;
      const timeout = window.setTimeout(fail, 4000);
      function fail() {
        window.clearTimeout(timeout);
        script.remove();
        reject(new Error("Unable to load Tally"));
      }
      script.onload = () => {
        window.clearTimeout(timeout);
        resolve();
      };
      script.onerror = fail;
      document.head.appendChild(script);
    }).catch((error) => {
      tallyScript = undefined;
      throw error;
    });
  }
  return tallyScript;
}

export default function TestimonialButton({
  className = "",
  variant,
  label = "> SUBMIT_YOUR_STORY",
  loadingLabel = "> OPENING_FORM",
}: {
  className?: string;
  variant?: "primary" | "secondary";
  label?: string;
  loadingLabel?: string;
}) {
  const appStyle = variant === "primary"
    ? "inline-block border border-accent-primary bg-accent-primary/20 text-accent-primary hover:bg-accent-primary/30"
    : variant === "secondary" ? "inline-block border border-state-disabled bg-background-secondary text-text-primary hover:border-accent-primary" : "";
  const [loading, setLoading] = useState(false);

  async function openForm(event: MouseEvent<HTMLAnchorElement>) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (loading) return;
    setLoading(true);
    try {
      await loadTally();
      const tally = (window as TallyWindow).Tally;
      if (!tally?.openPopup) throw new Error("Tally popup unavailable");
      tally.openPopup(formId);
    } catch {
      window.location.assign(formUrl);
    } finally {
      setLoading(false);
    }
  }

  return (
    <a href={formUrl} onClick={openForm} className={`${appStyle} ${className}`} aria-busy={loading}>
      {loading ? loadingLabel : label}
    </a>
  );
}
