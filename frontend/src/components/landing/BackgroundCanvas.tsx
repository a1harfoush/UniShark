"use client";
import { useEffect, useRef } from "react";
import { animateWhileVisible } from "./ui/visible-animation";

/** Subtle drifting particle field + radial vignette, fixed behind everything. */
export default function BackgroundCanvas() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let viewportW = innerWidth;
    let viewportH = innerHeight;
    let gradient: CanvasGradient;

    const dots = Array.from({ length: 80 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: Math.random() * 1.8 + 0.5,
      a: Math.random() * 0.36 + 0.1,
      vx: (Math.random() - 0.5) * 0.0004,
      vy: (Math.random() - 0.5) * 0.0004,
    }));

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      viewportW = innerWidth;
      viewportH = innerHeight;
      canvas.width = Math.floor(viewportW * dpr);
      canvas.height = Math.floor(viewportH * dpr);
      canvas.style.width = viewportW + "px";
      canvas.style.height = viewportH + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      gradient = ctx.createRadialGradient(
        viewportW * 0.5,
        viewportH * 0.14,
        0,
        viewportW * 0.5,
        viewportH * 0.14,
        viewportW * 0.85,
      );
      gradient.addColorStop(0, "rgba(137,221,255,0.07)");
      gradient.addColorStop(0.5, "rgba(7,9,13,0.26)");
      gradient.addColorStop(1, "rgba(7,9,13,1)");
    };

    const draw = (time: number) => {
      ctx.clearRect(0, 0, viewportW, viewportH);
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, viewportW, viewportH);

      const cellSize = 120;
      const buckets = new Map<string, number[]>();
      for (let i = 0; i < dots.length; i++) {
        const cellX = Math.floor((dots[i].x * viewportW) / cellSize);
        const cellY = Math.floor((dots[i].y * viewportH) / cellSize);
        const key = `${cellX}:${cellY}`;
        const bucket = buckets.get(key);
        if (bucket) bucket.push(i);
        else buckets.set(key, [i]);
      }

      // faint connecting lines between near dots
      for (let i = 0; i < dots.length; i++) {
        const x = dots[i].x * viewportW;
        const y = dots[i].y * viewportH;
        const cellX = Math.floor(x / cellSize);
        const cellY = Math.floor(y / cellSize);

        for (let ox = -1; ox <= 1; ox++) {
          for (let oy = -1; oy <= 1; oy++) {
            const bucket = buckets.get(`${cellX + ox}:${cellY + oy}`);
            if (!bucket) continue;

            for (const j of bucket) {
              if (j <= i) continue;
              const dx = x - dots[j].x * viewportW;
              const dy = y - dots[j].y * viewportH;
              const d = Math.hypot(dx, dy);
              if (d < 120) {
                ctx.beginPath();
                ctx.moveTo(x, y);
                ctx.lineTo(dots[j].x * viewportW, dots[j].y * viewportH);
                ctx.strokeStyle = `rgba(137,221,255,${(1 - d / 120) * 0.05})`;
                ctx.lineWidth = 0.6;
                ctx.stroke();
              }
            }
          }
        }
      }

      dots.forEach((dot, i) => {
        dot.x += dot.vx;
        dot.y += dot.vy;
        if (dot.x < 0) dot.x = 1;
        if (dot.x > 1) dot.x = 0;
        if (dot.y < 0) dot.y = 1;
        if (dot.y > 1) dot.y = 0;
        const pulse = Math.sin(time * 0.002 + i) * 0.5 + 0.5;
        ctx.beginPath();
        ctx.arc(dot.x * viewportW, dot.y * viewportH, dot.r + pulse * 1.2, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(137,221,255,${dot.a * (0.25 + pulse * 0.65)})`;
        ctx.fill();
      });

    };

    resize();
    const stop = animateWhileVisible(canvas, draw, 30);
    window.addEventListener("resize", resize, { passive: true });

    return () => {
      stop();
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      className="fixed inset-0 -z-10 h-full w-full bg-[#07090d]"
    />
  );
}


