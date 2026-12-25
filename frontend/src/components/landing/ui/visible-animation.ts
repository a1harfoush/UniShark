export function animateWhileVisible(element: Element, draw: FrameRequestCallback, maxFps = 60) {
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let visible = typeof IntersectionObserver === "undefined";
  let frame: number | null = null;
  let lastFrame = -Infinity;
  const interval = 1000 / maxFps;

  function tick(time: number) {
    if (time - lastFrame >= interval - 1) {
      lastFrame = time;
      draw(time);
    }
    frame = requestAnimationFrame(tick);
  }

  let drewStatic = false;

  function drawOnce() {
    if (drewStatic) return;
    drewStatic = true;
    const now = typeof performance !== "undefined" ? performance.now() : 0;
    lastFrame = now;
    draw(now);
  }

  function update() {
    if (visible && !document.hidden && !motion.matches) {
      drewStatic = true;
      frame ??= requestAnimationFrame(tick);
    } else {
      if (frame !== null) {
        cancelAnimationFrame(frame);
        frame = null;
      }
      if (visible) {
        drawOnce();
      }
    }
  }

  const observer = typeof IntersectionObserver === "undefined" ? null : new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    update();
  });
  observer?.observe(element);
  document.addEventListener("visibilitychange", update);
  motion.addEventListener("change", update);
  update();

  return () => {
    if (frame !== null) cancelAnimationFrame(frame);
    observer?.disconnect();
    document.removeEventListener("visibilitychange", update);
    motion.removeEventListener("change", update);
  };
}
