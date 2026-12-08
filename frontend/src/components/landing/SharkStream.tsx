"use client";
import { useEffect, useRef } from "react";
import { animateWhileVisible } from "./ui/visible-animation";
import { prepareWithSegments, layoutNextLineRange, materializeLineRange } from "@chenglou/pretext";
import type { LayoutCursor } from "@chenglou/pretext";

const STREAM_TEXT = (
  "[06:12] DULMS opened. UniShark authenticates, decrypts credentials, launches Selenium. " +
  "[06:13] New calculus assignment detected. Due date shifted 48 hours earlier than last snapshot. " +
  "[06:14] Absence ledger compared. Two entries changed, one needs review before Friday. " +
  "[06:15] Discord, Telegram, and email alerts queued with course context. " +
  "[06:16] CAPTCHA service ready. Retries throttled. Portal traffic kept within careful limits. " +
  "[06:17] Registration seat detected. Alert prioritized because the window can close fast. " +
  "[06:18] Audit trail synced. Redis releases worker. Dashboard refreshes. "
).repeat(8);

/**
 * Full-bleed interactive log stream. Renders as an absolute background that
 * fills its (relatively positioned) parent. A shark parts the text and is
 * steered by the cursor anywhere over the parent.
 */
export default function SharkStream() {
  const stageRef = useRef<HTMLDivElement>(null);
  const linesRef = useRef<HTMLDivElement>(null);
  const sharkRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const stage = stageRef.current;
    const linesEl = linesRef.current;
    const sharkEl = sharkRef.current;
    if (!stage || !linesEl || !sharkEl) return;

    const state = { x: 200, y: 300, tx: NaN, ty: NaN, angle: 0 };
    const last = { x: state.x, y: state.y };
    const domPool: HTMLSpanElement[] = [];
    let layoutDirty = true;
    let lastLayoutTime = 0;

    let prepared: ReturnType<typeof prepareWithSegments> | null = null;
    let lastFontStr = "";
    const fontFamily = getComputedStyle(stage).fontFamily;

    // Follow the cursor only while it is actively moving; otherwise the shark
    // returns to swimming on its own.
    let lastMove = -99999;
    const onGlobalMove = (e: MouseEvent) => {
      if (document.hidden) return;
      state.tx = e.clientX;
      state.ty = e.clientY;
      lastMove = performance.now();
    };
    document.addEventListener("mousemove", onGlobalMove, { passive: true });

    function layout() {
      const rect = linesEl!.getBoundingClientRect();
      if (!rect.width || !rect.height) return;

      const vw = window.innerWidth;
      let fontSizePx = vw * 0.01;
      if (fontSizePx < 11) fontSizePx = 11;
      if (fontSizePx > 14) fontSizePx = 14;
      const fontStr = `700 ${fontSizePx}px ${fontFamily}`;
      
      if (fontStr !== lastFontStr) {
        prepared = prepareWithSegments(STREAM_TEXT, fontStr, { wordBreak: 'keep-all' });
        lastFontStr = fontStr;
      }
      if (!prepared) return;
      const preparedText = prepared;

      const lh = rect.width < 640 ? 26 : 32;
      const sharkX = state.x - rect.left;
      const sharkY = state.y - rect.top;
      
      // Calculate dynamic rotated ellipse bounding box so the hole perfectly fits the shark
      const baseRx = rect.width < 640 ? 110 : 170;
      const baseRy = rect.width < 640 ? 50 : 66;
      const cosA = Math.cos(state.angle);
      const sinA = Math.sin(state.angle);
      const rx = Math.sqrt(Math.pow(baseRx * cosA, 2) + Math.pow(baseRy * sinA, 2));
      const ry = Math.sqrt(Math.pow(baseRx * sinA, 2) + Math.pow(baseRy * cosA, 2));
      
      const lines = Math.ceil(rect.height / lh) + 1;
      let cursor: LayoutCursor = { segmentIndex: 0, graphemeIndex: 0 };
      let nodeIndex = 0;

      function push(text: string, x: number, y: number, width: number, alpha: string) {
        let span = domPool[nodeIndex];
        if (!span) {
          span = document.createElement("span");
          span.className = "stream-line";
          span.style.left = "0px";
          span.style.top = "0px";
          span.style.overflow = "hidden";
          linesEl!.appendChild(span);
          domPool.push(span);
        }
        if (span.textContent !== text) span.textContent = text;
        span.style.transform = `translate3d(${x}px, ${y}px, 0)`;
        span.style.width = `${Math.max(40, width)}px`;
        span.style.lineHeight = `${lh}px`;
        span.style.opacity = alpha;
        span.style.display = "block";
        nodeIndex++;
      }

      function pushRange(x: number, y: number, maxWidth: number, alpha: string) {
        if (maxWidth <= 20) return;
        let range = layoutNextLineRange(preparedText, cursor, maxWidth);
        if (!range) {
           cursor = { segmentIndex: 0, graphemeIndex: 0 };
           range = layoutNextLineRange(preparedText, cursor, maxWidth);
           if (!range) return;
        }
        const line = materializeLineRange(preparedText, range);
        cursor = range.end;
        push(line.text, x, y, line.width, alpha);
      }

      for (let i = 0; i < lines; i++) {
        const y = i * lh;
        const cyy = y + lh * 0.5;
        const dy = cyy - sharkY;
        const intersects = Math.abs(dy) < ry;
        const alpha = String(0.16 + ((i % 6) / 10) * 0.22);
        
        if (intersects) {
          const span = Math.sqrt(1 - (dy * dy) / (ry * ry)) * rx + 28;
          const leftW = Math.max(0, sharkX - span);
          const rightX = Math.min(rect.width, sharkX + span);
          const rightW = Math.max(0, rect.width - rightX);
          
          if (leftW > 20) pushRange(0, y, leftW, alpha);
          if (rightW > 20) pushRange(rightX, y, rightW, alpha);
        } else {
          pushRange(0, y, rect.width, alpha);
        }
      }

      for (let i = nodeIndex; i < domPool.length; i++) domPool[i].style.display = "none";
    }

    function animate(time: number) {
      const rect = stage!.getBoundingClientRect();

      // Natural wandering swim path (layered lissajous = lively figure-eight roam)
      const idleX =
        rect.left +
        rect.width *
          (0.5 + Math.sin(time * 0.00045) * 0.34 + Math.sin(time * 0.00123) * 0.08);
      const idleY =
        rect.top +
        rect.height *
          (0.5 + Math.sin(time * 0.00075) * 0.3 + Math.cos(time * 0.00037) * 0.07);

      // Follow the cursor only for a moment after it last moved, then resume swimming.
      const following = Number.isFinite(state.tx) && time - lastMove < 1800;
      const targetX = following ? state.tx : idleX;
      const targetY = following ? state.ty : idleY;

      // Snappier when chasing the cursor, smoother & calmer while cruising.
      const ease = following ? 0.08 : 0.035;
      state.x += (targetX - state.x) * ease;
      state.y += (targetY - state.y) * ease;

      const dx = state.x - last.x;
      const dy = state.y - last.y;
      // Keep facing the travel direction; ignore micro-jitter so it glides.
      if (Math.hypot(dx, dy) > 0.4) state.angle = Math.atan2(dy, dx || 1);
      last.x = state.x;
      last.y = state.y;
      sharkEl!.style.transform = `translate3d(${state.x - rect.left - 90}px, ${
        state.y - rect.top - 42
      }px, 0) rotate(${state.angle}rad)`;
      if (layoutDirty || time - lastLayoutTime > 34) {
        layout();
        layoutDirty = false;
        lastLayoutTime = time;
      }
    }

    const onResize = () => {
      layoutDirty = true;
    };

    window.addEventListener("resize", onResize, { passive: true });

    const stop = animateWhileVisible(stage, animate);

    return () => {
      stop();
      document.removeEventListener("mousemove", onGlobalMove);
      window.removeEventListener("resize", onResize);
      domPool.forEach((s) => s.remove());
    };
  }, []);

  return (
    <div
      ref={stageRef}
      aria-hidden="true"
      className="absolute inset-0 overflow-hidden [background:radial-gradient(circle_at_50%_40%,rgba(137,221,255,.07),transparent_45%)]"
    >
      <div ref={linesRef} className="absolute inset-0 overflow-hidden" />

      <div
        ref={sharkRef}
        className="pointer-events-none absolute left-0 top-0 z-[2] h-[84px] w-[180px] [filter:saturate(1.15)_drop-shadow(0_12px_34px_rgba(72,200,239,.4))]"
      >
        <svg viewBox="0 0 220 100" xmlns="http://www.w3.org/2000/svg" className="h-full w-full">
          <defs>
            <linearGradient
              id="stream-shark-grad"
              x1="0"
              x2="220"
              y1="0"
              y2="100"
              gradientUnits="userSpaceOnUse"
            >
              <stop stopColor="#e8fbff" />
              <stop offset="0.42" stopColor="#89ddff" />
              <stop offset="1" stopColor="#48c8ef" />
            </linearGradient>
          </defs>
          <path
            className="shark-tail"
            d="M50 50 10 18c15 20 15 44 0 64l40-32Z"
            fill="#89ddff"
            opacity=".95"
          />
          <path
            className="shark-tail shark-tail-2"
            d="M53 50 18 32c10 12 10 24 0 36l35-18Z"
            fill="#48c8ef"
            opacity=".7"
          />
          <path
            d="M205 50c-28-28-94-30-155-5 7 15 67 30 126 19 16-3 25-8 29-14Z"
            fill="url(#stream-shark-grad)"
          />
          <path d="M113 32 138 8c-1 16 4 24 13 30-17-3-28-5-38-6Z" fill="#c8f4ff" opacity=".88" />
          <path d="M144 60 116 90c18-8 31-18 42-30Z" fill="#89ddff" opacity=".82" />
          <circle cx="184" cy="43" r="3.2" fill="#030a06" />
          <circle cx="184.5" cy="42.5" r="1.3" fill="#89ddff" />
        </svg>
      </div>
    </div>
  );
}


