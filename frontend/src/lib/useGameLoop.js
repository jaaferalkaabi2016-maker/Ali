import { useEffect, useRef } from "react";

/**
 * requestAnimationFrame game loop with a stable dt.
 * callback(dt, t) is called every frame where dt is clamped seconds.
 */
export function useGameLoop(callback, running = true) {
  const cbRef = useRef(callback);
  cbRef.current = callback;

  useEffect(() => {
    if (!running) return;
    let raf = 0;
    let last = performance.now();
    const frame = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      cbRef.current(dt, now / 1000);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [running]);
}
