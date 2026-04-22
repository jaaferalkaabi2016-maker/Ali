import { useEffect, useRef, useState } from "react";
import { useKeyboard } from "@/lib/useKeyboard";
import { PLAYER_COLORS, KEYMAPS } from "@/lib/constants";

export function makeTouchState(n = 4) {
  return Array.from({ length: n }, () => ({
    vec: { dx: 0, dy: 0 },
    _heldLen: 0,
    act: { pressed: false, _edge: false, edge() { const v = this._edge; this._edge = false; return v; } },
  }));
}

export function readPlayerInput(seat, keys, consume, touchVec, touchAct) {
  const km = KEYMAPS[seat];
  let x = 0, y = 0;
  if (keys.current[km.left]) x -= 1;
  if (keys.current[km.right]) x += 1;
  if (keys.current[km.up]) y -= 1;
  if (keys.current[km.down]) y += 1;
  if (touchVec && Math.hypot(touchVec.dx, touchVec.dy) > 0.1) {
    x = touchVec.dx; y = touchVec.dy;
  }
  const action = keys.current[km.action] || (touchAct && touchAct.pressed);
  const actionEdge = consume(km.action) || (touchAct && touchAct.edge());
  return { x, y, action: !!action, actionEdge };
}

export function TouchControls({ humanCount = 1, touchState }) {
  const positions = [
    { left: 16, bottom: 16 },
    { right: 16, bottom: 16 },
    { left: 16, top: 72 },
    { right: 16, top: 72 },
  ];
  return (
    <>
      {Array.from({ length: Math.min(humanCount, 4) }, (_, i) => (
        <Stick key={i} pos={positions[i]} state={touchState[i]} color={PLAYER_COLORS[i].hex} seat={i} />
      ))}
    </>
  );
}

function Stick({ pos, state, color, seat }) {
  const baseRef = useRef(null);
  const stickRef = useRef(null);
  useEffect(() => {
    const base = baseRef.current; if (!base) return;
    let active = null; const R = 50;
    const update = (cx, cy) => {
      const r = base.getBoundingClientRect();
      let dx = cx - (r.left + r.width / 2), dy = cy - (r.top + r.height / 2);
      const len = Math.hypot(dx, dy);
      if (len > R) { dx = dx / len * R; dy = dy / len * R; }
      if (stickRef.current) stickRef.current.style.transform = `translate(${dx}px,${dy}px)`;
      state.vec.dx = dx / R; state.vec.dy = dy / R;
      state._heldLen = Math.hypot(state.vec.dx, state.vec.dy);
    };
    const start = (e) => {
      e.preventDefault();
      const t = e.changedTouches?.[0] || e;
      active = t.identifier ?? "m";
      update(t.clientX, t.clientY);
    };
    const move = (e) => {
      e.preventDefault();
      const t = Array.from(e.changedTouches || []).find(tt => tt.identifier === active) || e;
      update(t.clientX, t.clientY);
    };
    const end = () => {
      active = null;
      if (state._heldLen > 0.25) state.act._edge = true;
      state._heldLen = 0;
      if (stickRef.current) stickRef.current.style.transform = "translate(0,0)";
      state.vec.dx = 0; state.vec.dy = 0;
    };
    base.addEventListener("touchstart", start, { passive: false });
    base.addEventListener("touchmove", move, { passive: false });
    base.addEventListener("touchend", end);
    base.addEventListener("mousedown", start);
    const mm = (e) => { if (active) move(e); };
    const mu = () => { if (active) end(); };
    window.addEventListener("mousemove", mm);
    window.addEventListener("mouseup", mu);
    return () => {
      base.removeEventListener("touchstart", start);
      base.removeEventListener("touchmove", move);
      base.removeEventListener("touchend", end);
      base.removeEventListener("mousedown", start);
      window.removeEventListener("mousemove", mm);
      window.removeEventListener("mouseup", mu);
    };
  }, [state]);
  return (
    <div ref={baseRef} data-testid={`joystick-${seat}`}
      style={{
        ...pos, position: "absolute", width: 140, height: 140, borderRadius: "50%",
        background: "rgba(255,255,255,.18)", border: `5px solid ${color}`,
        touchAction: "none", boxShadow: `0 0 30px ${color}88`,
      }}
    >
      <div ref={stickRef} style={{
        position: "absolute", left: 40, top: 40, width: 60, height: 60, borderRadius: "50%",
        background: color, border: "4px solid #fff", pointerEvents: "none",
        boxShadow: `0 0 25px ${color}`,
      }} />
    </div>
  );
}

export function TankButton({ state, color = "#ffd23f", seat = 0 }) {
  const btnRef = useRef(null);
  useEffect(() => {
    const b = btnRef.current; if (!b) return;
    const dn = (e) => { e.preventDefault(); state.act.pressed = true; state.act._edge = true; };
    const up = (e) => { e.preventDefault(); state.act.pressed = false; };
    b.addEventListener("touchstart", dn, { passive: false });
    b.addEventListener("touchend", up, { passive: false });
    b.addEventListener("mousedown", dn);
    b.addEventListener("mouseup", up);
    b.addEventListener("mouseleave", up);
    return () => {
      b.removeEventListener("touchstart", dn);
      b.removeEventListener("touchend", up);
      b.removeEventListener("mousedown", dn);
      b.removeEventListener("mouseup", up);
      b.removeEventListener("mouseleave", up);
    };
  }, [state]);
  return (
    <button ref={btnRef} data-testid={`tank-btn-${seat}`}
      style={{
        position: "absolute", right: 30, bottom: 30, width: 120, height: 120,
        borderRadius: "50%", border: `6px solid #fff`, background: color,
        color: "#1f1f2e", fontSize: 38, fontWeight: 900, fontFamily: "Fredoka, sans-serif",
        boxShadow: `0 10px 0 #1f1f2e, 0 0 40px ${color}`, cursor: "pointer",
        touchAction: "none",
      }}
    >
      🔥
    </button>
  );
}

export function Scoreboard({ playerCount, scores, label = "", ammo = null }) {
  return (
    <div className="sp-hud" data-testid="scoreboard">
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", pointerEvents: "auto" }}>
        {Array.from({ length: playerCount }, (_, i) => (
          <div key={i} className="sp-scorepill">
            <div className="dot" style={{ background: PLAYER_COLORS[i].hex }} />
            <strong>{scores[i]}</strong>
          </div>
        ))}
      </div>
      <div style={{ display: "flex", gap: 8 }}>
        {ammo !== null && (
          <div className="sp-scorepill" style={{ background: "#fff" }}>
            🔫 {"●".repeat(Math.floor(ammo))}{"○".repeat(5 - Math.floor(ammo))}
          </div>
        )}
        {label && <div className="sp-scorepill" style={{ background: "#fff" }}>{label}</div>}
      </div>
    </div>
  );
}

export function useCanvasGame() {
  const canvasRef = useRef(null);
  const kb = useKeyboard();
  const [size, setSize] = useState({ w: 960, h: 600 });
  useEffect(() => {
    const on = () => setSize({
      w: Math.min(window.innerWidth - 8, 1200),
      h: Math.min(window.innerHeight - 8, 720),
    });
    on();
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, []);
  return { canvasRef, keys: kb.keys, consume: kb.consume, size };
}

/** Simple AI: approach target, strafe, fire action periodically. */
export function driveAIBot(bot, self, targets, dt) {
  let best = null, bd = Infinity;
  for (const t of targets) {
    if (!t || t.alive === false || t === self) continue;
    const d = Math.hypot(t.x - self.x, t.y - self.y);
    if (d < bd) { bd = d; best = t; }
  }
  if (!best) { bot.vec.dx = 0; bot.vec.dy = 0; return; }
  const desired = 130;
  const dx = best.x - self.x, dy = best.y - self.y;
  const len = Math.hypot(dx, dy) || 1;
  const nx = dx / len, ny = dy / len;
  const strafe = Math.sin(performance.now() / 500 + (self.seed || 0)) * 0.4;
  let mx = nx, my = ny;
  if (bd < desired) { mx = -nx; my = -ny; }
  mx += -ny * strafe; my += nx * strafe;
  const ml = Math.hypot(mx, my) || 1;
  bot.vec.dx = mx / ml * 0.85;
  bot.vec.dy = my / ml * 0.85;
  bot._fireT = (bot._fireT || 0) - dt;
  if (bot._fireT <= 0 && bd < 280) {
    bot.act._edge = true;
    bot._fireT = 1.0 + Math.random() * 1.2;
  }
}

/** Ammo system: 5 max, 1 per 1.5s. Use: const ammo=useRef({v:5,t:0}); tickAmmo(ammo,dt); consumeAmmo(ammo) */
export function tickAmmo(amRef, dt) {
  const a = amRef.current;
  a.t += dt;
  if (a.v < 5 && a.t >= 1.5) { a.v += 1; a.t = 0; }
}
export function canFire(amRef) { return amRef.current.v >= 1; }
export function consumeAmmo(amRef) {
  if (amRef.current.v < 1) return false;
  amRef.current.v -= 1;
  return true;
}
