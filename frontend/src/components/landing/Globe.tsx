"use client";
import { useEffect, useRef } from "react";
import { animateWhileVisible } from "./ui/visible-animation";

type City = { lat: number; lon: number; label: string; active: boolean };

/** Responsive wireframe globe that fills its (relatively positioned) parent. */
export default function Globe() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    const fontFamily = getComputedStyle(cv).fontFamily;

    let W = 0;
    let H = 0;
    let cx = 0;
    let cy = 0;
    let R = 0;
    let rotY = 0;
    let scanLon = 0;

    const cities: City[] = [
      { lat: 30.1, lon: 31.2, label: "Cairo", active: true },
      { lat: 41.0, lon: 28.9, label: "Istanbul", active: false },
      { lat: 51.5, lon: -0.12, label: "London", active: false },
      { lat: 35.7, lon: 139.7, label: "Tokyo", active: false },
      { lat: 40.7, lon: -74, label: "New York", active: false },
      { lat: -33.9, lon: 18.4, label: "Cape Town", active: false },
      { lat: 1.35, lon: 103.8, label: "Singapore", active: false },
    ];

    function resize() {
      const rect = cv!.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const nextW = rect.width || 460;
      const nextH = rect.height || 460;
      if (nextW === W && nextH === H && cv!.width === Math.floor(nextW * dpr)) return;
      W = nextW;
      H = nextH;
      cv!.width = Math.floor(W * dpr);
      cv!.height = Math.floor(H * dpr);
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      cx = W / 2;
      cy = H / 2;
      R = Math.min(W, H) * 0.45;
    }

    function proj(lat: number, lon: number) {
      const phi = ((90 - lat) * Math.PI) / 180;
      const theta = ((lon + (rotY * 180) / Math.PI) * Math.PI) / 180;
      const x3 = R * Math.sin(phi) * Math.cos(theta);
      const y3 = R * Math.cos(phi);
      const z3 = R * Math.sin(phi) * Math.sin(theta);
      const persp = (z3 + R * 2.5) / (R * 3.5);
      return { x: cx + x3 * persp, y: cy - y3 * persp, z: z3, vis: z3 > -R * 0.12 };
    }

    function draw(time: number) {
      ctx!.clearRect(0, 0, W, H);

      // atmosphere
      const g = ctx!.createRadialGradient(cx, cy, R * 0.5, cx, cy, R * 1.6);
      g.addColorStop(0, "rgba(137,221,255,.05)");
      g.addColorStop(0.7, "rgba(137,221,255,.02)");
      g.addColorStop(1, "transparent");
      ctx!.fillStyle = g;
      ctx!.beginPath();
      ctx!.arc(cx, cy, R * 1.6, 0, Math.PI * 2);
      ctx!.fill();

      // sphere shading
      const sphere = ctx!.createRadialGradient(cx - R * 0.3, cy - R * 0.3, R * 0.1, cx, cy, R);
      sphere.addColorStop(0, "rgba(20,40,52,.4)");
      sphere.addColorStop(1, "rgba(4,10,16,.7)");
      ctx!.fillStyle = sphere;
      ctx!.beginPath();
      ctx!.arc(cx, cy, R, 0, Math.PI * 2);
      ctx!.fill();

      for (let lat = -80; lat <= 80; lat += 20) {
        ctx!.beginPath();
        let f = true;
        for (let lon = 0; lon <= 360; lon += 4) {
          const p = proj(lat, lon);
          if (!p.vis) {
            f = true;
            continue;
          }
          if (f) {
            ctx!.moveTo(p.x, p.y);
          } else {
            ctx!.lineTo(p.x, p.y);
          }
          f = false;
        }
        ctx!.strokeStyle = "rgba(137,221,255,.16)";
        ctx!.lineWidth = 0.7;
        ctx!.stroke();
      }
      for (let lon = 0; lon < 360; lon += 20) {
        ctx!.beginPath();
        let f = true;
        for (let lat = -85; lat <= 85; lat += 3) {
          const p = proj(lat, lon);
          if (!p.vis) {
            f = true;
            continue;
          }
          if (f) {
            ctx!.moveTo(p.x, p.y);
          } else {
            ctx!.lineTo(p.x, p.y);
          }
          f = false;
        }
        ctx!.strokeStyle = "rgba(137,221,255,.12)";
        ctx!.lineWidth = 0.7;
        ctx!.stroke();
      }

      // scan meridian
      ctx!.beginPath();
      let sf = true;
      for (let lat = -85; lat <= 85; lat += 2) {
        const p = proj(lat, scanLon);
        if (!p.vis) {
          sf = true;
          continue;
        }
        if (sf) {
          ctx!.moveTo(p.x, p.y);
        } else {
          ctx!.lineTo(p.x, p.y);
        }
        sf = false;
      }
      ctx!.strokeStyle = "rgba(140,255,55,.4)";
      ctx!.lineWidth = 1.4;
      ctx!.shadowColor = "#8cff37";
      ctx!.shadowBlur = 6;
      ctx!.stroke();
      ctx!.shadowBlur = 0;

      cities.forEach((c) => {
        const p = proj(c.lat, c.lon);
        if (!p.vis) return;
        const col = c.active ? "#8cff37" : "rgba(137,221,255,.5)";
        if (c.active) {
          const ring = ((time % 2200) / 2200) * R * 0.22;
          ctx!.beginPath();
          ctx!.arc(p.x, p.y, ring, 0, Math.PI * 2);
          ctx!.strokeStyle = `rgba(140,255,55,${Math.max(0, 0.4 - ring / (R * 0.5))})`;
          ctx!.lineWidth = 1;
          ctx!.stroke();
        }
        ctx!.beginPath();
        ctx!.arc(p.x, p.y, c.active ? 5 : 3, 0, Math.PI * 2);
        ctx!.fillStyle = col;
        ctx!.shadowColor = c.active ? "#8cff37" : "#89ddff";
        ctx!.shadowBlur = c.active ? 14 : 5;
        ctx!.fill();
        ctx!.shadowBlur = 0;
        ctx!.font = `9px ${fontFamily},monospace`;
        ctx!.fillStyle = c.active ? "rgba(140,255,55,.8)" : "rgba(137,221,255,.4)";
        ctx!.fillText(c.label, p.x + 8, p.y + 3);
      });

      // rim
      ctx!.beginPath();
      ctx!.arc(cx, cy, R, 0, Math.PI * 2);
      ctx!.strokeStyle = "rgba(137,221,255,.30)";
      ctx!.lineWidth = 1.2;
      ctx!.stroke();

      rotY += 0.004;
      scanLon = (scanLon + 0.8) % 360;
    }

    resize();
    window.addEventListener("resize", resize, { passive: true });

    const stop = animateWhileVisible(cv, draw);

    return () => {
      stop();
      window.removeEventListener("resize", resize);
    };
  }, []);

  return <canvas ref={ref} aria-hidden="true" className="block h-full w-full" />;
}


