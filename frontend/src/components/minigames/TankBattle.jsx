import { useEffect, useRef, useState } from "react";
import { useCanvasGame, readPlayerInput, TouchControls, makeTouchState, Scoreboard } from "./_shared";
import { useGameLoop } from "@/lib/useGameLoop";
import { PLAYER_COLORS } from "@/lib/constants";

export default function TankBattle({ playerCount, teamMode, onFinish }) {
  const { canvasRef, keys, consume, size } = useCanvasGame();
  const [scores, setScores] = useState(Array(playerCount).fill(0));
  const touchStateRef = useRef(makeTouchState(playerCount));
  const stateRef = useRef(null);
  const [running, setRunning] = useState(true);
  const [timeLeft, setTimeLeft] = useState(45);

  // Initialize tanks
  useEffect(() => {
    const W = size.w, H = size.h;
    const spawns = [
      { x: 100, y: 100, a: Math.PI / 4 },
      { x: W - 100, y: H - 100, a: Math.PI + Math.PI / 4 },
      { x: W - 100, y: 100, a: Math.PI * 3 / 4 },
      { x: 100, y: H - 100, a: -Math.PI / 4 },
    ];
    stateRef.current = {
      tanks: Array.from({ length: playerCount }, (_, i) => ({
        ...spawns[i], vx: 0, vy: 0, alive: true, cooldown: 0, team: teamMode ? (i < 2 ? 0 : 1) : i,
      })),
      bullets: [],
      walls: generateWalls(W, H),
      t: 0,
    };
  }, [size.w, size.h, playerCount, teamMode]);

  // Countdown
  useEffect(() => {
    if (!running) return;
    if (timeLeft <= 0) { endGame(); return; }
    const t = setTimeout(() => setTimeLeft(x => x - 1), 1000);
    return () => clearTimeout(t);
  }, [timeLeft, running]);

  const endGame = () => {
    setRunning(false);
    const s = scores;
    const points = s.map((v) => v); // raw kills as points
    setTimeout(() => onFinish({ points }), 500);
  };

  useGameLoop((dt) => {
    const s = stateRef.current;
    if (!s) return;
    s.t += dt;
    const W = size.w, H = size.h;

    // Update tanks
    for (let i = 0; i < s.tanks.length; i++) {
      const t = s.tanks[i];
      if (!t.alive) continue;
      const inp = readPlayerInput(i, keys, consume, touchStateRef.current[i].vec, touchStateRef.current[i].act);
      // rotate
      t.a += inp.x * 3 * dt;
      // move forward/backward along heading using inp.y
      const speed = 160;
      const fwd = -inp.y; // up = forward
      t.vx = Math.cos(t.a) * fwd * speed;
      t.vy = Math.sin(t.a) * fwd * speed;
      const nx = t.x + t.vx * dt;
      const ny = t.y + t.vy * dt;
      if (!collideWalls(nx, t.y, 16, s.walls) && nx > 20 && nx < W - 20) t.x = nx;
      if (!collideWalls(t.x, ny, 16, s.walls) && ny > 20 && ny < H - 20) t.y = ny;
      // shoot
      t.cooldown -= dt;
      if (inp.actionEdge && t.cooldown <= 0) {
        t.cooldown = 0.5;
        s.bullets.push({
          x: t.x + Math.cos(t.a) * 22,
          y: t.y + Math.sin(t.a) * 22,
          vx: Math.cos(t.a) * 420, vy: Math.sin(t.a) * 420,
          owner: i, team: t.team, life: 3,
        });
      }
    }

    // Update bullets
    for (let b of s.bullets) {
      b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
      // bounce off walls
      if (b.x < 4 || b.x > W - 4) { b.vx *= -1; b.x = Math.max(4, Math.min(W - 4, b.x)); }
      if (b.y < 4 || b.y > H - 4) { b.vy *= -1; b.y = Math.max(4, Math.min(H - 4, b.y)); }
      for (const w of s.walls) {
        if (b.x > w.x && b.x < w.x + w.w && b.y > w.y && b.y < w.y + w.h) {
          // simple reflect by closest axis
          const dxl = Math.abs(b.x - w.x), dxr = Math.abs(b.x - (w.x + w.w));
          const dyt = Math.abs(b.y - w.y), dyb = Math.abs(b.y - (w.y + w.h));
          const m = Math.min(dxl, dxr, dyt, dyb);
          if (m === dxl || m === dxr) b.vx *= -1; else b.vy *= -1;
          b.x += b.vx * dt * 2; b.y += b.vy * dt * 2;
        }
      }
      // hit tanks
      for (let i = 0; i < s.tanks.length; i++) {
        const t = s.tanks[i];
        if (!t.alive) continue;
        if (teamMode && t.team === b.team && b.owner !== i) continue;
        const d = Math.hypot(b.x - t.x, b.y - t.y);
        if (d < 18) {
          t.alive = false;
          b.life = -1;
          if (b.owner !== i) {
            setScores(prev => {
              const ns = [...prev];
              ns[b.owner] += 1;
              return ns;
            });
          }
          // respawn after 1.5s
          setTimeout(() => { if (stateRef.current) { t.alive = true; t.x = 50 + Math.random() * (W - 100); t.y = 50 + Math.random() * (H - 100); } }, 1500);
          break;
        }
      }
    }
    s.bullets = s.bullets.filter(b => b.life > 0);

    // Draw
    const cv = canvasRef.current;
    if (!cv) return;
    cv.width = W; cv.height = H;
    const ctx = cv.getContext("2d");
    ctx.fillStyle = "#2e4d1f";
    ctx.fillRect(0, 0, W, H);
    // Grid
    ctx.strokeStyle = "rgba(255,255,255,.05)";
    for (let x = 0; x < W; x += 40) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    for (let y = 0; y < H; y += 40) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

    // Walls
    for (const w of s.walls) {
      ctx.fillStyle = "#5d4037";
      ctx.fillRect(w.x, w.y, w.w, w.h);
      ctx.strokeStyle = "#3e2723"; ctx.lineWidth = 3;
      ctx.strokeRect(w.x, w.y, w.w, w.h);
    }

    // Tanks
    for (let i = 0; i < s.tanks.length; i++) {
      const t = s.tanks[i];
      if (!t.alive) continue;
      drawTank(ctx, t.x, t.y, t.a, PLAYER_COLORS[i].hex);
    }

    // Bullets
    for (const b of s.bullets) {
      ctx.fillStyle = "#fff";
      ctx.strokeStyle = "#000"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(b.x, b.y, 4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
  }, running);

  return (
    <div className="sp-canvas-wrap" style={{ background: "#1b2e0e" }} data-testid="game-tank">
      <canvas ref={canvasRef} className="sp-canvas" />
      <Scoreboard playerCount={playerCount} scores={scores} label={`⏱ ${timeLeft}s`} />
      <TouchControls playerCount={playerCount} touchState={touchStateRef.current} />
    </div>
  );
}

function generateWalls(W, H) {
  return [
    { x: W / 2 - 20, y: 80, w: 40, h: 140 },
    { x: W / 2 - 20, y: H - 220, w: 40, h: 140 },
    { x: 160, y: H / 2 - 20, w: 140, h: 40 },
    { x: W - 300, y: H / 2 - 20, w: 140, h: 40 },
    { x: W / 2 - 80, y: H / 2 - 80, w: 160, h: 160 },
  ];
}
function collideWalls(x, y, r, walls) {
  for (const w of walls) {
    if (x + r > w.x && x - r < w.x + w.w && y + r > w.y && y - r < w.y + w.h) return true;
  }
  return false;
}

function drawTank(ctx, x, y, a, color) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(a);
  // body
  ctx.fillStyle = color; ctx.strokeStyle = "#1f1f2e"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(-16, -12, 32, 24, 4); ctx.fill(); ctx.stroke();
  // treads
  ctx.fillStyle = "#1f1f2e";
  ctx.fillRect(-18, -14, 4, 28);
  ctx.fillRect(14, -14, 4, 28);
  // barrel
  ctx.fillStyle = "#37474f";
  ctx.fillRect(0, -3, 26, 6);
  ctx.strokeRect(0, -3, 26, 6);
  // turret
  ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2);
  ctx.fillStyle = "#455a64"; ctx.fill(); ctx.stroke();
  ctx.restore();
}
