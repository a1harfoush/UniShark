"use client";
import { useEffect, useRef } from "react";
import { animateWhileVisible } from "./ui/visible-animation";
import { useLandingLanguage } from "./language";

type Blip = {
  a: number;
  d: number;
  t: "OK" | "WARN" | "INFO";
  label: string;
  x: number;
  y: number;
};

export default function Radar() {
  const { isArabic } = useLandingLanguage();
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    const fontFamily = getComputedStyle(cv).fontFamily;

    const SIZE = 500;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    cv.width = SIZE * dpr;
    cv.height = SIZE * dpr;
    
    // Set responsive CSS layout styling with a 1:1 aspect ratio constraint
    cv.style.width = "100%";
    cv.style.maxWidth = SIZE + "px";
    cv.style.height = "auto";
    cv.style.aspectRatio = "1/1";
    
    ctx.scale(dpr, dpr);

    const W = SIZE;
    const H = SIZE;
    const cx = W / 2;
    const cy = H / 2;
    const r = 195;
    let angle = 0;

    const blipConfig = [
      { a: 0.8, d: 0.52, t: "OK", label: "CSC322" },
      { a: 2.3, d: 0.4, t: "WARN", label: "MATH301" },
      { a: 3.7, d: 0.68, t: "OK", label: "DB-301" },
      { a: 5.0, d: 0.48, t: "INFO", label: "CSC211" },
      { a: 1.35, d: 0.8, t: "WARN", label: "CSC301" },
      { a: 4.4, d: 0.62, t: "INFO", label: "ENG214" },
    ] satisfies Array<Omit<Blip, "x" | "y">>;
    const blips: Blip[] = blipConfig.map((b) => ({
      ...b,
      x: Math.cos(b.a) * r * b.d,
      y: Math.sin(b.a) * r * b.d,
    }));
    const cm: Record<string, string> = { OK: "#8cff37", WARN: "#ffb020", INFO: "#89ddff" };
    const bracketCorners = [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const;
    const dirs = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"].map((d, i) => {
      const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
      return { d, a, x: Math.cos(a) * (r + 22), y: Math.sin(a) * (r + 22) };
    });

    const trailAngle = Math.PI * 1.25;
    const trail = Array.from({ length: 64 }, (_, index) => {
      const progress = index / 64;
      return { offset: progress * trailAngle, fill: `rgba(140, 255, 180, ${Math.pow(1 - progress, 2.2) * 0.18})` };
    });

    const frame = () => {
      ctx.clearRect(0, 0, W, H);
      ctx.save();
      ctx.translate(cx, cy);

      // deep ambient bloom
      const bg = ctx.createRadialGradient(0, 0, 0, 0, 0, r + 38);
      bg.addColorStop(0, "rgba(137,221,255,.08)");
      bg.addColorStop(0.55, "rgba(137,221,255,.02)");
      bg.addColorStop(1, "transparent");
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.arc(0, 0, r + 38, 0, Math.PI * 2);
      ctx.fill();

      // dark dish base
      const dish = ctx.createRadialGradient(0, -20, 10, 0, 0, r);
      dish.addColorStop(0, "rgba(10,20,26,.55)");
      dish.addColorStop(1, "rgba(4,8,12,.85)");
      ctx.fillStyle = dish;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();

      // range rings + labels
      for (let i = 1; i <= 4; i++) {
        const ri = (r / 4) * i;
        ctx.beginPath();
        ctx.arc(0, 0, ri, 0, Math.PI * 2);
        const al = 0.06 + i * 0.04;
        ctx.strokeStyle = `rgba(137,221,255,${al})`;
        ctx.lineWidth = i === 4 ? 1.5 : 0.8;
        ctx.stroke();
        if (i < 4) {
          ctx.font = `11px ${fontFamily}, monospace`;
          ctx.fillStyle = `rgba(137,221,255,${al + 0.1})`;
          ctx.textAlign = "left";
          ctx.fillText(`${i * 25}%`, ri + 4, -4);
        }
      }

      // radial spokes (glow when swept)
      for (let a = 0; a < Math.PI * 2; a += Math.PI / 6) {
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        
        let da = (angle - a) % (Math.PI * 2);
        if (da < 0) da += Math.PI * 2;
        const spokeFreshness = da < 0.4 ? Math.max(0, 1 - da / 0.4) : 0;
        
        ctx.strokeStyle = spokeFreshness > 0
          ? `rgba(137,221,255,${0.06 + spokeFreshness * 0.15})`
          : "rgba(137,221,255,.06)";
        ctx.lineWidth = spokeFreshness > 0 ? 1.0 : 0.7;
        ctx.stroke();
      }

      // perimeter ticks (glow when swept)
      for (let deg = 0; deg < 360; deg += 5) {
        const a = (deg * Math.PI) / 180;
        const major = deg % 30 === 0;
        const len = major ? 9 : deg % 15 === 0 ? 6 : 3;
        
        let da = (angle - a) % (Math.PI * 2);
        if (da < 0) da += Math.PI * 2;
        const tickFreshness = da < 0.3 ? Math.max(0, 1 - da / 0.3) : 0;

        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        ctx.lineTo(Math.cos(a) * (r + len), Math.sin(a) * (r + len));
        
        const baseAlpha = major ? 0.4 : 0.13;
        ctx.strokeStyle = tickFreshness > 0
          ? `rgba(137,221,255,${baseAlpha + tickFreshness * 0.4})`
          : major ? "rgba(137,221,255,.4)" : "rgba(137,221,255,.13)";
        ctx.lineWidth = major ? 1.2 : 0.6;
        ctx.stroke();
      }

      // direction labels (pulse when swept)
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      dirs.forEach(({ d, a, x, y }) => {
        let da = (angle - a) % (Math.PI * 2);
        if (da < 0) da += Math.PI * 2;
        const labelFreshness = da < 0.4 ? Math.max(0, 1 - da / 0.4) : 0;
        
        ctx.font = `bold 12px ${fontFamily}, monospace`;
        ctx.fillStyle = d === "N" 
          ? `rgba(140,255,55,${0.8 + labelFreshness * 0.2})` 
          : `rgba(137,221,255,${0.34 + labelFreshness * 0.46})`;
        ctx.fillText(d, x, y);
      });
      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";

      // crosshair
      ctx.strokeStyle = "rgba(137,221,255,.1)";
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 7]);
      ctx.beginPath();
      ctx.moveTo(-r - 8, 0);
      ctx.lineTo(r + 8, 0);
      ctx.moveTo(0, -r - 8);
      ctx.lineTo(0, r + 8);
      ctx.stroke();
      ctx.setLineDash([]);

      // sweep trail (conic-style afterglow with exponential phosphor decay)
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.clip();
      
      for (const { offset, fill } of trail) {
        const a = angle - offset;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, r, a - 0.062, a);
        ctx.closePath();
        ctx.fillStyle = fill;
        ctx.fill();
      }
      ctx.restore();

      // subtle analog sea-clutter noise specks near the sweep line
      ctx.fillStyle = "rgba(140, 255, 180, 0.25)";
      for (let i = 0; i < 6; i++) {
        const noiseAngle = angle - Math.random() * 0.35;
        const noiseDist = (Math.random() * 65) + 8; // concentrated near hub
        const nx = Math.cos(noiseAngle) * noiseDist;
        const ny = Math.sin(noiseAngle) * noiseDist;
        const size = Math.random() * 1.3 + 0.6;
        ctx.beginPath();
        ctx.arc(nx, ny, size, 0, Math.PI * 2);
        ctx.fill();
      }

      // sweep line + leading edge (hot cathode ray white core + green glow)
      const gx = Math.cos(angle) * r;
      const gy = Math.sin(angle) * r;
      
      // 1. Green sweep glow
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(gx, gy);
      ctx.strokeStyle = "rgba(140, 255, 55, 0.85)";
      ctx.lineWidth = 2.5;
      ctx.shadowColor = "#8cff37";
      ctx.shadowBlur = 7;
      ctx.stroke();
      ctx.shadowBlur = 0;

      // 2. High-intensity white core sweep line
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(gx, gy);
      ctx.strokeStyle = "rgba(255, 255, 255, 0.95)";
      ctx.lineWidth = 0.8;
      ctx.stroke();

      // sweep outer leading dot
      ctx.beginPath();
      ctx.arc(gx, gy, 2.6, 0, Math.PI * 2);
      ctx.fillStyle = "#c8ffae";
      ctx.shadowColor = "#8cff37";
      ctx.shadowBlur = 0;
      ctx.fill();
      ctx.shadowBlur = 0;

      // outer rim
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(137,221,255,.34)";
      ctx.lineWidth = 1.8;
      ctx.shadowColor = "#89ddff";
      ctx.shadowBlur = 2;
      ctx.stroke();
      ctx.shadowBlur = 0;

      // blips — light up instantly on sweep contact, decay slowly behind it
      blips.forEach((b) => {
        const bx = b.x;
        const by = b.y;
        const col = cm[b.t];

        // Real radar sweep hit-and-decay logic
        let diff = (angle - b.a) % (Math.PI * 2);
        if (diff < 0) diff += Math.PI * 2;
        
        // Target is visible for ~250 degrees behind the sweep line
        const freshness = diff < Math.PI * 1.4 ? Math.max(0, 1 - diff / (Math.PI * 1.4)) : 0;

        if (freshness > 0) {
          // 1. Sonar wave reflection (expands outward from point of impact)
          if (diff < 0.8) {
            const waveRadius = diff * 36;
            const waveAlpha = Math.max(0, 1 - diff / 0.8);
            ctx.beginPath();
            ctx.arc(bx, by, waveRadius, 0, Math.PI * 2);
            ctx.strokeStyle = col + Math.round(waveAlpha * 160).toString(16).padStart(2, "0");
            ctx.lineWidth = 1.0;
            ctx.stroke();
          }

          // 2. Lock brackets
          const ls = 9;
          const bracketAlpha = Math.round(freshness * 180).toString(16).padStart(2, "0");
          ctx.strokeStyle = col + bracketAlpha;
          ctx.lineWidth = 1.0;
          bracketCorners.forEach(([sx, sy]) => {
            ctx.beginPath();
            ctx.moveTo(bx + sx * ls, by + sy * (ls - 3));
            ctx.lineTo(bx + sx * ls, by + sy * ls);
            ctx.lineTo(bx + sx * (ls - 3), by + sy * ls);
            ctx.stroke();
          });

          // 3. Central hot core dot + outer glow dot
          const dotR = 4.2 + freshness * 1.8;
          ctx.beginPath();
          ctx.arc(bx, by, dotR, 0, Math.PI * 2);
          ctx.fillStyle = col;
          ctx.shadowColor = col;
          ctx.shadowBlur = 4;
          ctx.fill();
          ctx.shadowBlur = 0;

          // 4. Text Label (fades as it decays)
          if (freshness > 0.15) {
            ctx.font = `11px ${fontFamily}, monospace`;
            const labelAlpha = Math.round(freshness * 220).toString(16).padStart(2, "0");
            ctx.fillStyle = col + labelAlpha;
            ctx.fillText(b.label, bx + 9, by - 3);
          }
        }
      });

      // center hub
      ctx.beginPath();
      ctx.arc(0, 0, 5, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(137,221,255,.8)";
      ctx.shadowColor = "#89ddff";
      ctx.shadowBlur = 4;
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.restore();

      // HUD (Relocated to the top region to prevent overlapping with SystemStatus card)
      ctx.font = `12px ${fontFamily}, monospace`;
      ctx.textBaseline = "top";

      // HUD Left
      ctx.fillStyle = "rgba(137, 221, 255, 0.28)";
      ctx.fillText(isArabic ? "نقطة ٠٠١" : "NODE_001", 16, 16);
      ctx.fillStyle = "rgba(137, 221, 255, 0.4)";
      ctx.fillText(isArabic ? "مسح ١٫٥ هرتز" : "SCAN: 1.5Hz", 16, 34);

      // HUD Right
      ctx.textAlign = "right";
      ctx.fillStyle = "#8cff37";
      ctx.fillText(isArabic ? "● نشط" : "● ACTIVE", W - 16, 16);
      ctx.fillText(isArabic ? "● متابعة ٦ مواد" : "● TRACKING 6", W - 16, 34);

      // HUD Center (AZ / RNG)
      const deg = Math.round(((angle % (Math.PI * 2)) / (Math.PI * 2)) * 360);
      ctx.font = `11px ${fontFamily}, monospace`;
      ctx.fillStyle = "rgba(137, 221, 255, 0.35)";
      ctx.textAlign = "center";
      ctx.fillText(isArabic ? `زاوية ${deg}° · مدى ١٠٠٪` : `AZ ${String(deg).padStart(3, "0")}°  ·  RNG 100%`, cx, 16);

      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";

      angle += 0.010;
    };


    const stop = animateWhileVisible(cv, frame);

    // Resize handler
    const onResize = () => {
      const newDpr = Math.min(window.devicePixelRatio || 1, 1.5);
      cv.width = SIZE * newDpr;
      cv.height = SIZE * newDpr;
      ctx.setTransform(newDpr, 0, 0, newDpr, 0, 0);
    };
    window.addEventListener("resize", onResize, { passive: true });

    return () => {
      stop();
      window.removeEventListener("resize", onResize);
    };
  }, [isArabic]);

  return (
    <div aria-hidden="true" className="relative inline-block w-full max-w-[500px]" style={{ paddingTop: "75px" }}>
      <canvas ref={ref} width={500} height={500} className="block h-auto w-full max-w-full drop-shadow-[0_0_14px_rgba(137,221,255,0.12)]" />
      <div 
        className="pointer-events-none absolute left-0 right-0 bottom-0 flex items-center justify-center"
        style={{ top: "75px" }}
      >
        <svg
          viewBox="0 0 220 100"
          xmlns="http://www.w3.org/2000/svg"
          className="anim-sharkdrift w-40 opacity-[0.07] drop-shadow-[0_0_12px_rgba(137,221,255,0.6)]"
        >
          <path d="M205 50c-28-28-94-30-155-5 7 15 67 30 126 19 16-3 25-8 29-14Z" fill="#89ddff" />
          <path d="M113 32 138 8c-1 16 4 24 13 30-17-3-28-5-38-6Z" fill="#89ddff" />
          <path d="M144 60 116 90c18-8 31-18 42-30Z" fill="#89ddff" />
          <path d="M50 50 10 18c15 20 15 44 0 64l40-32Z" fill="#89ddff" />
          <circle cx="184" cy="43" r="3.2" fill="#030a06" />
        </svg>
      </div>
    </div>
  );
}


