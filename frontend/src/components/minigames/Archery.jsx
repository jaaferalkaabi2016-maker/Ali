import { useEffect, useRef, useState } from "react";
import { useCanvasGame, readPlayerInput, TouchControls, makeTouchState, Scoreboard } from "./_shared";
import { useGameLoop } from "@/lib/useGameLoop";
import { PLAYER_COLORS } from "@/lib/constants";
import { drawStickman } from "@/lib/draw";

/**
 * Archery: Players stand on left, moving targets on right.
 * Aim angle controlled by up/down; charge power by holding action; release to shoot.
 * 30s to score as many as possible.
 */
export default function Archery({ playerCount = 4, humanCount = 1, onFinish }) {
  const { canvasRef, keys, consume, size } = useCanvasGame();
  const touchStateRef = useRef(makeTouchState(playerCount));
  const stateRef = useRef(null);
  const [running, setRunning] = useState(true);
  const [timeLeft, setTimeLeft] = useState(25);
  const [scoresUI, setScoresUI] = useState(Array(playerCount).fill(0));

  useEffect(() => {
    const W = size.w, H = size.h;
    const laneH = (H - 40) / playerCount;
    stateRef.current = {
      W, H, laneH,
      players: Array.from({ length: playerCount }, (_, i) => ({
        x: 80, y: 20 + laneH * i + laneH / 2,
        angle: 0, // aim angle
        power: 0, charging: false,
        score: 0,
      })),
      arrows: [],
      targets: [],
      spawnT: 0, t: 0,
    };
  }, [size.w, size.h, playerCount]);

  useEffect(() => {
    if (!running) return;
    if (timeLeft <= 0) {
      setRunning(false);
      const pts = stateRef.current.players.map(p => p.score);
      // rank to points
      const ranked = pts.map((s, i) => ({ s, i })).sort((a, b) => b.s - a.s);
      const awards = [3, 2, 1, 0];
      const points = Array(playerCount).fill(0);
      ranked.forEach((r, idx) => { points[r.i] = awards[idx] || 0; });
      setTimeout(() => onFinish({ points }), 600);
      return;
    }
    const t = setTimeout(() => setTimeLeft(x => x - 1), 1000);
    return () => clearTimeout(t);
  }, [timeLeft, running]);

  useGameLoop((dt) => {
    const s = stateRef.current;
    if (!s) return;
    const { W, H, laneH } = s;
    s.t += dt;

    // Spawn targets periodically in each lane
    s.spawnT -= dt;
    if (s.spawnT <= 0) {
      s.spawnT = 1.2;
      for (let i = 0; i < playerCount; i++) {
        if (Math.random() < 0.85) {
          s.targets.push({
            lane: i,
            x: W - 80 - Math.random() * 120,
            y: 20 + laneH * i + 30 + Math.random() * (laneH - 60),
            vy: (Math.random() - 0.5) * 120,
            r: 18,
            hp: 1,
          });
        }
      }
    }

    for (const tgt of s.targets) {
      tgt.y += tgt.vy * dt;
      const top = 20 + laneH * tgt.lane + 20;
      const bot = 20 + laneH * tgt.lane + laneH - 20;
      if (tgt.y < top) { tgt.y = top; tgt.vy *= -1; }
      if (tgt.y > bot) { tgt.y = bot; tgt.vy *= -1; }
    }
    s.targets = s.targets.filter(t => t.hp > 0);

    // Players
    for (let i = 0; i < s.players.length; i++) {
      const p = s.players[i];
      if (i >= humanCount) {
        // AI archer: pick nearest target in lane, aim, charge, release
        const tgt = s.targets.find(t => t.lane === i);
        const ts = touchStateRef.current[i];
        if (tgt) {
          const desiredAngle = Math.atan2(tgt.y - p.y, tgt.x - p.x);
          const da = desiredAngle - p.angle;
          ts.vec.dy = Math.max(-1, Math.min(1, da * 3));
          ts.vec.dx = 0;
          ts.act.pressed = true;
          p._aiCharge = (p._aiCharge || 0) + dt;
          if (p._aiCharge > 0.8 + Math.random() * 0.5) {
            ts.act.pressed = false;
            p._aiCharge = 0;
          }
        } else { ts.act.pressed = false; }
      }
      const inp = readPlayerInput(i, keys, consume, touchStateRef.current[i].vec, touchStateRef.current[i].act);
      // Aim vertically with y input
      p.angle += inp.y * 2.5 * dt;
      p.angle = Math.max(-0.9, Math.min(0.9, p.angle));
      // Charge/Release
      if (inp.action && !p.charging) { p.charging = true; p.power = 0; }
      if (p.charging) {
        p.power = Math.min(1.0, p.power + dt * 1.4);
        if (!inp.action) {
          // release arrow
          const sp = 380 + p.power * 520;
          s.arrows.push({
            x: p.x + 28, y: p.y,
            vx: Math.cos(p.angle) * sp, vy: Math.sin(p.angle) * sp,
            owner: i, life: 2,
          });
          p.charging = false; p.power = 0;
        }
      }
    }

    // Arrows
    for (const a of s.arrows) {
      a.x += a.vx * dt; a.y += a.vy * dt; a.life -= dt;
      a.vy += 280 * dt; // gravity
      // Collide with targets
      for (const t of s.targets) {
        if (Math.hypot(t.x - a.x, t.y - a.y) < t.r) {
          t.hp = 0;
          a.life = -1;
          s.players[a.owner].score += 1;
          setScoresUI(s.players.map(p => p.score));
          break;
        }
      }
    }
    s.arrows = s.arrows.filter(a => a.life > 0 && a.x < W + 20 && a.y < H + 20);

    // Draw
    const cv = canvasRef.current; if (!cv) return;
    cv.width = W; cv.height = H;
    const ctx = cv.getContext("2d");
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#b39ddb"); g.addColorStop(1, "#ce93d8");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

    // Lanes
    for (let i = 0; i < playerCount; i++) {
      ctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,.05)" : "rgba(0,0,0,.05)";
      ctx.fillRect(0, 20 + laneH * i, W, laneH);
    }

    // Targets
    for (const t of s.targets) {
      for (let r = t.r; r > 3; r -= 4) {
        ctx.fillStyle = r % 8 < 4 ? "#fff" : "#e53935";
        ctx.beginPath(); ctx.arc(t.x, t.y, r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.strokeStyle = "#1f1f2e"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(t.x, t.y, t.r, 0, Math.PI * 2); ctx.stroke();
    }

    // Arrows
    for (const a of s.arrows) {
      const ang = Math.atan2(a.vy, a.vx);
      ctx.save(); ctx.translate(a.x, a.y); ctx.rotate(ang);
      ctx.strokeStyle = "#6d4c41"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(10, 0); ctx.stroke();
      ctx.fillStyle = "#ffeb3b";
      ctx.beginPath(); ctx.moveTo(10, 0); ctx.lineTo(4, -4); ctx.lineTo(4, 4); ctx.closePath(); ctx.fill();
      ctx.restore();
    }

    // Players with bow + aim line + power bar
    for (let i = 0; i < s.players.length; i++) {
      const p = s.players[i];
      drawStickman(ctx, p.x, p.y, 0, PLAYER_COLORS[i].hex, { t: s.t + i, holding: "bow" });
      // Aim line
      ctx.strokeStyle = "rgba(255,255,255,.5)"; ctx.setLineDash([6, 6]); ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(p.x + 28, p.y);
      ctx.lineTo(p.x + 28 + Math.cos(p.angle) * 120, p.y + Math.sin(p.angle) * 120);
      ctx.stroke(); ctx.setLineDash([]);
      // Power bar
      ctx.fillStyle = "#fff"; ctx.strokeStyle = "#1f1f2e"; ctx.lineWidth = 2;
      ctx.strokeRect(p.x - 20, p.y + 30, 60, 8);
      ctx.fillStyle = p.power > 0.8 ? "#ff4b5c" : "#3ddc84";
      ctx.fillRect(p.x - 20, p.y + 30, 60 * p.power, 8);
      // Score label
      ctx.fillStyle = "#fff"; ctx.strokeStyle = "#000"; ctx.lineWidth = 3;
      ctx.font = "bold 16px Fredoka"; ctx.textAlign = "left";
      ctx.strokeText(`P${i + 1}: ${p.score}`, 12, 20 + laneH * i + 20);
      ctx.fillText(`P${i + 1}: ${p.score}`, 12, 20 + laneH * i + 20);
    }
  }, running);

  return (
    <div className="sp-canvas-wrap" style={{ background: "#9575cd" }} data-testid="game-archery">
      <canvas ref={canvasRef} className="sp-canvas" />
      <Scoreboard playerCount={playerCount} scores={scoresUI} label={`⏱ ${timeLeft}s`} />
      <TouchControls humanCount={humanCount} touchState={touchStateRef.current} />
    </div>
  );
}
