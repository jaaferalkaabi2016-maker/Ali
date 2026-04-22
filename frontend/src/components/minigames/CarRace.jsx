import { useEffect, useRef, useState } from "react";
import { useCanvasGame, readPlayerInput, TouchControls, makeTouchState, Scoreboard } from "./_shared";
import { useGameLoop } from "@/lib/useGameLoop";
import { PLAYER_COLORS } from "@/lib/constants";

/**
 * Top-down car race. 3 laps around an oval track.
 * Points awarded by finish order: 3,2,1,0
 */
import { driveAIBot } from "./_shared";
import { drawCarSkin, drawTrailParticle } from "@/lib/draw";
import { makeScenery, renderScenery, drawRoadTile, drawCloud } from "@/lib/scenery";
import { loadStore } from "@/lib/store";
export default function CarRace({ playerCount = 4, humanCount = 1, teamMode, onFinish }) {
  const store = loadStore();
  const { canvasRef, keys, consume, size } = useCanvasGame();
  const touchStateRef = useRef(makeTouchState(playerCount));
  const stateRef = useRef(null);
  const [running, setRunning] = useState(true);
  const [finishOrder, setFinishOrder] = useState([]);
  const finishedRef = useRef(new Set());

  useEffect(() => {
    const W = size.w, H = size.h;
    // Define track as oval: outer and inner ellipse, start line at bottom
    const cx = W / 2, cy = H / 2;
    const outerR = { x: W / 2 - 40, y: H / 2 - 40 };
    const innerR = { x: W / 2 - 200, y: H / 2 - 180 };
    stateRef.current = {
      cx, cy, outerR, innerR,
      cars: Array.from({ length: playerCount }, (_, i) => ({
        x: cx - 40 + i * 28, y: cy + outerR.y - 30, // near start line
        a: -Math.PI / 2, // facing up (counter-clockwise start)
        speed: 0, lap: 0, lastAngle: Math.atan2(outerR.y - 30, -40 + i * 28),
        halfCross: false,
      })),
      totalLaps: 3,
      scenery: makeScenery(W, H, 7, "forest"),
      clouds: Array.from({ length: 5 }, (_, i) => ({ x: i * W / 5, y: 20 + (i % 2) * 30, s: 0.7 + Math.random() * 0.4, vx: 10 })),
    };
  }, [size.w, size.h, playerCount]);

  const endWhenAllDone = (order) => {
    // Assign points
    const pts = [3, 2, 1, 0];
    const points = Array(playerCount).fill(0);
    order.forEach((pi, idx) => { points[pi] = pts[idx] || 0; });
    setRunning(false);
    setTimeout(() => onFinish({ points }), 600);
  };

  useGameLoop((dt) => {
    const s = stateRef.current;
    if (!s) return;
    const W = size.w, H = size.h;

    for (let i = 0; i < s.cars.length; i++) {
      if (finishedRef.current.has(i)) continue;
      const c = s.cars[i];
      if (i >= humanCount) {
        // AI: drive toward next point on track centerline
        const nextA = c.lastAngle - 0.4;
        const cx = size.w / 2, cy = size.h / 2;
        const rX = (s.outerR.x + s.innerR.x) / 2, rY = (s.outerR.y + s.innerR.y) / 2;
        const target = { x: cx + Math.cos(nextA) * rX, y: cy + Math.sin(nextA) * rY };
        const ddx = target.x - c.x, ddy = target.y - c.y;
        const ta = Math.atan2(ddy, ddx);
        const da = Math.atan2(Math.sin(ta - c.a), Math.cos(ta - c.a));
        touchStateRef.current[i].vec.dx = Math.max(-1, Math.min(1, da * 2));
        touchStateRef.current[i].vec.dy = -1; // accelerate
      }
      const inp = readPlayerInput(i, keys, consume, touchStateRef.current[i].vec, touchStateRef.current[i].act);
      // Up = accelerate; action also accelerates
      const accel = (-inp.y > 0 || inp.action) ? 260 : (inp.y > 0 ? -180 : 0);
      c.speed += accel * dt;
      c.speed *= 0.98;
      c.speed = Math.max(-80, Math.min(260, c.speed));
      c.a += inp.x * 2.4 * dt * (c.speed > 0 ? 1 : -1);

      let nx = c.x + Math.cos(c.a) * c.speed * dt;
      let ny = c.y + Math.sin(c.a) * c.speed * dt;

      // Keep within track: distance from center must be between inner and outer
      const dx = nx - s.cx, dy = ny - s.cy;
      // Normalize to ellipse space
      const outerCheck = (dx / s.outerR.x) ** 2 + (dy / s.outerR.y) ** 2;
      const innerCheck = (dx / s.innerR.x) ** 2 + (dy / s.innerR.y) ** 2;
      if (outerCheck > 1.0 || innerCheck < 1.0) {
        // off-track: slow down
        c.speed *= 0.5;
        nx = c.x + Math.cos(c.a) * c.speed * dt;
        ny = c.y + Math.sin(c.a) * c.speed * dt;
      }
      c.x = nx; c.y = ny;

      // Lap counting via angle
      const angle = Math.atan2(c.y - s.cy, c.x - s.cx);
      // counter-clockwise direction = decreasing angle typically; track crossings of "top" (angle near -PI/2) and "bottom" (PI/2)
      if (c.lastAngle < 0 && angle >= 0 && Math.abs(c.lastAngle - angle) < Math.PI) {
        c.halfCross = true;
      }
      if (c.lastAngle > 0 && angle <= 0 && c.halfCross && Math.abs(c.lastAngle - angle) < Math.PI) {
        c.lap += 1;
        c.halfCross = false;
        if (c.lap >= s.totalLaps && !finishedRef.current.has(i)) {
          finishedRef.current.add(i);
          setFinishOrder(prev => {
            const np = [...prev, i];
            if (np.length >= playerCount || np.length >= 3) {
              setTimeout(() => endWhenAllDone(np.length >= playerCount ? np : [...np, ...Array.from({length: playerCount}, (_, k) => k).filter(k => !np.includes(k))]), 200);
            }
            return np;
          });
        }
      }
      c.lastAngle = angle;
    }

    // Draw
    const cv = canvasRef.current; if (!cv) return;
    cv.width = W; cv.height = H;
    const ctx = cv.getContext("2d");
    // Grass background
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, "#aed581"); bg.addColorStop(1, "#7cb342");
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    // Scenery outside track
    const trackClip = (x, y) => {
      const dx = x - s.cx, dy = y - s.cy;
      return (dx / s.outerR.x) ** 2 + (dy / s.outerR.y) ** 2 > 1.15;
    };
    for (const it of s.scenery) {
      if (trackClip(it.x, it.y)) {
        const { drawTree, drawBush, drawRock } = require("@/lib/scenery");
        if (it.type === "tree") drawTree(ctx, it.x, it.y, it.s);
        else if (it.type === "bush") drawBush(ctx, it.x, it.y, it.s);
        else if (it.type === "rock") drawRock(ctx, it.x, it.y, it.s);
      }
    }
    // Clouds
    for (const c of s.clouds) {
      c.x += c.vx * dt; if (c.x > W + 60) c.x = -60;
      drawCloud(ctx, c.x, c.y, c.s);
    }
    // Track (asphalt)
    ctx.fillStyle = "#424242";
    ctx.beginPath(); ctx.ellipse(s.cx, s.cy, s.outerR.x, s.outerR.y, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#7cb342";
    ctx.beginPath(); ctx.ellipse(s.cx, s.cy, s.innerR.x, s.innerR.y, 0, 0, Math.PI * 2); ctx.fill();
    // Center field flags
    const { drawFlag } = require("@/lib/scenery");
    drawFlag(ctx, s.cx - 40, s.cy, "#ff4b5c");
    drawFlag(ctx, s.cx + 40, s.cy, "#4aa8ff");
    // Dashed center line on track
    ctx.strokeStyle = "#fff"; ctx.lineWidth = 2; ctx.setLineDash([12, 12]);
    const midRX = (s.outerR.x + s.innerR.x) / 2, midRY = (s.outerR.y + s.innerR.y) / 2;
    ctx.beginPath(); ctx.ellipse(s.cx, s.cy, midRX, midRY, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    // Edges
    ctx.lineWidth = 4; ctx.strokeStyle = "#fff";
    ctx.beginPath(); ctx.ellipse(s.cx, s.cy, s.outerR.x, s.outerR.y, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(s.cx, s.cy, s.innerR.x, s.innerR.y, 0, 0, Math.PI * 2); ctx.stroke();
    // Start/finish line
    ctx.fillStyle = "#fff";
    for (let k = 0; k < 6; k++) {
      ctx.fillRect(s.cx - 3 + (k % 2) * 8, s.cy + s.innerR.y + Math.floor(k / 2) * 10, 8, 8);
    }
    ctx.fillStyle = "#000";
    for (let k = 0; k < 6; k++) {
      ctx.fillRect(s.cx - 3 + ((k + 1) % 2) * 8, s.cy + s.innerR.y + Math.floor(k / 2) * 10, 8, 8);
    }

    // Cars
    for (let i = 0; i < s.cars.length; i++) {
      const c = s.cars[i];
      drawCarSkin(ctx, c.x, c.y, c.a, PLAYER_COLORS[i].hex, i === 0 ? store.equippedCar : "basic");
      // trail
      if (i === 0 && store.equippedTrail !== "none") {
        c._trail = c._trail || [];
        c._trail.push({ x: c.x, y: c.y, life: 1 });
        if (c._trail.length > 25) c._trail.shift();
        for (const p of c._trail) { drawTrailParticle(ctx, p.x, p.y, store.equippedTrail, p.life); p.life -= dt * 1.6; }
        c._trail = c._trail.filter(p => p.life > 0);
      }
      // HUD labels
      ctx.fillStyle = "#fff"; ctx.strokeStyle = "#000"; ctx.lineWidth = 3;
      ctx.font = "bold 14px Fredoka, sans-serif";
      ctx.textAlign = "center";
      ctx.strokeText(`P${i + 1} L${c.lap + 1}/${s.totalLaps}`, c.x, c.y - 22);
      ctx.fillText(`P${i + 1} L${c.lap + 1}/${s.totalLaps}`, c.x, c.y - 22);
    }
  }, running);

  return (
    <div className="sp-canvas-wrap" style={{ background: "#558b2f" }} data-testid="game-race">
      <canvas ref={canvasRef} className="sp-canvas" />
      <Scoreboard playerCount={playerCount} scores={Array(playerCount).fill(0).map((_, i) => finishOrder.includes(i) ? `✓${finishOrder.indexOf(i)+1}` : "🏁")} />
      <TouchControls humanCount={humanCount} touchState={touchStateRef.current} />
    </div>
  );
}

function drawCar(ctx, x, y, a, color) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(a);
  ctx.fillStyle = "#1f1f2e";
  ctx.fillRect(-16, -10, 4, 20); ctx.fillRect(12, -10, 4, 20);
  ctx.fillStyle = color; ctx.strokeStyle = "#1f1f2e"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(-14, -8, 28, 16, 4); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#90caf9";
  ctx.fillRect(-2, -7, 10, 14);
  ctx.restore();
}
