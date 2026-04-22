import { useEffect, useRef } from "react";

/**
 * Attach touch joystick to an element. Writes dx/dy (-1..1) into `out` ref.
 */
export function useTouchJoystick(baseRef, stickRef, outRef) {
  useEffect(() => {
    const base = baseRef.current;
    if (!base) return;
    let activeId = null;
    const radius = 50;

    const getRect = () => base.getBoundingClientRect();

    const handleStart = (e) => {
      e.preventDefault();
      const t = e.changedTouches ? e.changedTouches[0] : e;
      activeId = e.changedTouches ? t.identifier : "mouse";
      handleMove(e);
    };
    const handleMove = (e) => {
      e.preventDefault();
      const rect = getRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      let clientX, clientY;
      if (e.changedTouches) {
        const t = Array.from(e.changedTouches).find(tt => tt.identifier === activeId) || e.changedTouches[0];
        clientX = t.clientX; clientY = t.clientY;
      } else { clientX = e.clientX; clientY = e.clientY; }
      let dx = clientX - cx, dy = clientY - cy;
      const len = Math.hypot(dx, dy);
      if (len > radius) { dx = dx / len * radius; dy = dy / len * radius; }
      if (stickRef.current) {
        stickRef.current.style.transform = `translate(${dx}px, ${dy}px)`;
      }
      outRef.current.dx = dx / radius;
      outRef.current.dy = dy / radius;
    };
    const handleEnd = (e) => {
      activeId = null;
      if (stickRef.current) stickRef.current.style.transform = "translate(0,0)";
      outRef.current.dx = 0;
      outRef.current.dy = 0;
    };

    base.addEventListener("touchstart", handleStart, { passive: false });
    base.addEventListener("touchmove", handleMove, { passive: false });
    base.addEventListener("touchend", handleEnd);
    base.addEventListener("touchcancel", handleEnd);
    return () => {
      base.removeEventListener("touchstart", handleStart);
      base.removeEventListener("touchmove", handleMove);
      base.removeEventListener("touchend", handleEnd);
      base.removeEventListener("touchcancel", handleEnd);
    };
  }, [baseRef, stickRef, outRef]);
}
