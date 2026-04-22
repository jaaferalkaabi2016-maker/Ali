import { useEffect, useRef, useState } from "react";
import { useKeyboard } from "@/lib/useKeyboard";
import { KEYMAPS, PLAYER_COLORS } from "@/lib/constants";

/**
 * A small helper hook used by canvas minigames.
 * Provides: canvasRef, ctx via callback, keyboard refs, dimensions.
 */
export function useCanvasGame({ width = 960, height = 600 } = {}) {
  const canvasRef = useRef(null);
  const { keys, consume } = useKeyboard();
  const [size, setSize] = useState({ w: width, h: height });

  useEffect(() => {
    const onResize = () => {
      const w = Math.min(window.innerWidth - 16, 1100);
      const h = Math.min(window.innerHeight - 16, 700);
      setSize({ w, h });
    };
    onResize();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  return { canvasRef, keys, consume, size };
}

/**
 * Read normalized input vector for a player seat (0-3) from keyboard + touch joystick.
 * Returns { x: -1..1, y: -1..1, action: bool, actionEdge: bool }
 */
export function readPlayerInput(seat, keys, consume, touchVec, touchAction) {
  const km = KEYMAPS[seat];
  let x = 0, y = 0;
  if (keys.current[km.left]) x -= 1;
  if (keys.current[km.right]) x += 1;
  if (keys.current[km.up]) y -= 1;
  if (keys.current[km.down]) y += 1;
  // touch
  if (touchVec && (Math.abs(touchVec.dx) > 0.1 || Math.abs(touchVec.dy) > 0.1)) {
    x = touchVec.dx; y = touchVec.dy;
  }
  const action = keys.current[km.action] || (touchAction && touchAction.pressed);
  const actionEdge = consume(km.action) || (touchAction && touchAction.edge());
  return { x, y, action: !!action, actionEdge };
}

/**
 * Touch controls bar: draws joysticks and action buttons for each player.
 * Provides refs into `touchState` array (per seat).
 */
export function TouchControls({ playerCount, touchState }) {
  // One joystick + action per seat arranged around canvas corners
  const positions = [
    { stick: { left: 12, bottom: 12 },        act: { left: 170, bottom: 40 } },
    { stick: { right: 12, bottom: 12 },       act: { right: 170, bottom: 40 } },
    { stick: { left: 12, top: 12 },           act: { left: 170, top: 40 } },
    { stick: { right: 12, top: 12 },          act: { right: 170, top: 40 } },
  ];

  return (
    <>
      {Array.from({ length: playerCount }, (_, i) => (
        <TouchPad key={i} seat={i} pos={positions[i]} state={touchState[i]} color={PLAYER_COLORS[i].hex} />
      ))}
    </>
  );
}

function TouchPad({ seat, pos, state, color }) {
  const baseRef = useRef(null);
  const stickRef = useRef(null);
  const actRef = useRef(null);

  useEffect(() => {
    const base = baseRef.current;
    if (!base) return;
    let activeId = null;
    const radius = 50;

    const update = (clientX, clientY) => {
      const rect = base.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      let dx = clientX - cx, dy = clientY - cy;
      const len = Math.hypot(dx, dy);
      if (len > radius) { dx = dx / len * radius; dy = dy / len * radius; }
      if (stickRef.current) stickRef.current.style.transform = `translate(${dx}px, ${dy}px)`;
      state.vec.dx = dx / radius;
      state.vec.dy = dy / radius;
    };

    const start = (e) => {
      e.preventDefault();
      const t = e.changedTouches?.[0] || e;
      activeId = t.identifier ?? "m";
      update(t.clientX, t.clientY);
    };
    const move = (e) => {
      e.preventDefault();
      const t = Array.from(e.changedTouches || []).find(tt => tt.identifier === activeId) || e;
      update(t.clientX, t.clientY);
    };
    const end = () => {
      activeId = null;
      if (stickRef.current) stickRef.current.style.transform = "translate(0,0)";
      state.vec.dx = 0; state.vec.dy = 0;
    };

    base.addEventListener("touchstart", start, { passive: false });
    base.addEventListener("touchmove", move, { passive: false });
    base.addEventListener("touchend", end);
    base.addEventListener("touchcancel", end);
    return () => {
      base.removeEventListener("touchstart", start);
      base.removeEventListener("touchmove", move);
      base.removeEventListener("touchend", end);
      base.removeEventListener("touchcancel", end);
    };
  }, [state]);

  useEffect(() => {
    const btn = actRef.current;
    if (!btn) return;
    const down = (e) => { e.preventDefault(); state.act.pressed = true; state.act._edge = true; };
    const up = (e) => { e.preventDefault(); state.act.pressed = false; };
    btn.addEventListener("touchstart", down, { passive: false });
    btn.addEventListener("touchend", up, { passive: false });
    btn.addEventListener("mousedown", down);
    btn.addEventListener("mouseup", up);
    return () => {
      btn.removeEventListener("touchstart", down);
      btn.removeEventListener("touchend", up);
      btn.removeEventListener("mousedown", down);
      btn.removeEventListener("mouseup", up);
    };
  }, [state]);

  return (
    <>
      <div
        ref={baseRef}
        className="sp-touch"
        data-testid={`joystick-${seat}`}
        style={{ ...pos.stick, position: "absolute", borderColor: color }}
      >
        <div ref={stickRef} className="sp-touch-stick" />
      </div>
      <button
        ref={actRef}
        data-testid={`action-btn-${seat}`}
        className="sp-action-btn"
        style={{
          ...pos.act,
          position: "absolute",
          background: color,
          color: seat === 2 ? "#1f1f2e" : "#fff",
        }}
      >
        A
      </button>
    </>
  );
}

export function makeTouchState(n = 4) {
  return Array.from({ length: n }, () => ({
    vec: { dx: 0, dy: 0 },
    act: {
      pressed: false,
      _edge: false,
      edge() { const v = this._edge; this._edge = false; return v; },
    },
  }));
}

export function Scoreboard({ playerCount, scores, label = "" }) {
  return (
    <div className="sp-hud" data-testid="scoreboard">
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", pointerEvents: "auto" }}>
        {Array.from({ length: playerCount }, (_, i) => (
          <div key={i} className="sp-scorepill">
            <div className="dot" style={{ background: PLAYER_COLORS[i].hex }} />
            <span>P{i + 1}</span>
            <strong>{scores[i]}</strong>
          </div>
        ))}
      </div>
      {label && <div className="sp-scorepill" style={{ background: "#fff" }}>{label}</div>}
    </div>
  );
}
