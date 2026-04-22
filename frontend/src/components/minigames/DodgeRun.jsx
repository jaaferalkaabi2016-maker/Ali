import { useEffect, useRef, useState } from "react";
import { useCanvasGame, readPlayerInput, TouchControls, makeTouchState, Scoreboard } from "./_shared";
import { useGameLoop } from "@/lib/useGameLoop";
import { PLAYER_COLORS } from "@/lib/constants";
import { drawStickman } from "@/lib/draw";

/**
 * Dodge Run: stickmen run on a treadmill; obstacles fly from the right.
 * Each player stays in their horizontal lane (column). Move up/down lane
 * and jump/slide via action. Last standing wins.
 *
 * We'll keep it simple: each player can move left/right (stick direction) inside their assigned zone,
 * obstacles fall from above. Stay alive longest = more points.
 */
export default function DodgeRun({ playerCount = 4, humanCount = 1, teamMode, onFinish }) {
  const { canvasRef, keys, consume, size } = useCanvasGame();
  const touchStateRef = useRef(makeTouchState(playerCount));
  const stateRef = useRef(null);
  const [running, setRunning] = useState(true);

  useEffect(() => {
    const W = size.w, H = size.h;
    const groundY = H - 80;
    const laneW = W / playerCount;
    stateRef.current = {
      W, H, groundY, laneW,
      players: Array.from({ length: playerCount }, (_, i) => ({
        x: laneW * i + laneW / 2,
        y: groundY,
        vy: 0,
        onGround: true,
        alive: true,
        timeAlive: 0,
      })),
      obstacles: [],
      t: 0,
      spawn: 0.8,
      finished: false,
    };
  }, [size.w, size.h, playerCount]);

  useGameLoop((dt) => {
    const s = stateRef.current;
    if (!s || s.finished) return;
    const { W, H, groundY, laneW } = s;
    s.t += dt;

    // Difficulty ramp
    const spawnInterval = Math.max(0.3, 0.9 - s.t * 0.03);

    // Spawn obstacles
    s.spawn -= dt;
    if (s.spawn <= 0) {
      s.spawn = spawnInterval;
      const lane = Math.floor(Math.random() * playerCount);
      s.obstacles.push({
        x: lane * laneW + laneW / 2,
        y: -40,
        vy: 260 + Math.random() * 180 + s.t * 10,
        r: 20,
        type: Math.random() < 0.3 ? "spike" : "log",
      });
    }
    // Update obstacles
    for (const o of s.obstacles) { o.y += o.vy * dt; }
    s.obstacles = s.obstacles.filter(o => o.y < H + 40);

    // Players
    for (let i = 0; i < s.players.length; i++) {
      const p = s.players[i];
      if (!p.alive) continue;
      p.timeAlive += dt;
      if (i >= humanCount) {
        // AI: dodge nearest incoming obstacle by moving horizontally away, jump if close
        let nearest = null, bd = Infinity;
        for (const o of s.obstacles) {
          if (Math.abs(o.x - p.x) < laneW / 2) {
            const d = Math.abs(o.y - p.y);
            if (d < bd) { bd = d; nearest = o; }
          }
        }
        const ts = touchStateRef.current[i];
        if (nearest) {
          ts.vec.dx = o => (nearest.x > p.x ? -0.8 : 0.8);
          ts.vec.dx = (nearest.x > p.x ? -0.8 : 0.8);
          ts.vec.dy = bd < 100 && p.onGround ? -1 : 0;
          if (bd < 90 && p.onGround) ts.act._edge = true;
        } else { ts.vec.dx = 0; ts.vec.dy = 0; }
      }
      const inp = readPlayerInput(i, keys, consume, touchStateRef.current[i].vec, touchStateRef.current[i].act);
      // horizontal within lane
      const laneMin = i * laneW + 24, laneMax = (i + 1) * laneW - 24;
      p.x += inp.x * 260 * dt;
      if (p.x < laneMin) p.x = laneMin;
      if (p.x > laneMax) p.x = laneMax;
      // jump
      if ((inp.actionEdge || inp.y < -0.5) && p.onGround) { p.vy = -560; p.onGround = false; }
      p.vy += 1600 * dt;
      p.y += p.vy * dt;
      if (p.y >= groundY) { p.y = groundY; p.vy = 0; p.onGround = true; }

      // Collisions
      for (const o of s.obstacles) {
        const dx = o.x - p.x, dy = o.y - (p.y - 20);
        if (Math.hypot(dx, dy) < o.r + 14) {
          p.alive = false;
        }
      }
    }

    // Check end condition
    const aliveCount = s.players.filter(p => p.alive).length;
    if (aliveCount <= 1 || s.t > 60) {
      s.finished = true;
      setRunning(false);
      // Points based on time alive
      const sorted = [...s.players].map((p, i) => ({ i, t: p.timeAlive })).sort((a, b) => b.t - a.t);
      const awards = [3, 2, 1, 0];
      const points = Array(playerCount).fill(0);
      sorted.forEach((r, idx) => { points[r.i] = awards[idx] || 0; });
      setTimeout(() => onFinish({ points }), 800);
    }

    // Draw
    const cv = canvasRef.current; if (!cv) return;
    cv.width = W; cv.height = H;
    const ctx = cv.getContext("2d");
    // Sky
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#26c6da"); g.addColorStop(1, "#80deea");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // Lane dividers
    for (let i = 1; i < playerCount; i++) {
      ctx.strokeStyle = "rgba(255,255,255,.4)"; ctx.lineWidth = 2;
      ctx.setLineDash([8, 8]);
      ctx.beginPath(); ctx.moveTo(i * laneW, 0); ctx.lineTo(i * laneW, H); ctx.stroke();
    }
    ctx.setLineDash([]);
    // Ground
    ctx.fillStyle = "#6d4c41"; ctx.fillRect(0, groundY, W, H - groundY);
    // Moving ground stripes (treadmill)
    ctx.fillStyle = "#8bc34a"; ctx.fillRect(0, groundY, W, 12);
    ctx.fillStyle = "#558b2f";
    const off = (s.t * 120) % 40;
    for (let x = -off; x < W; x += 40) {
      ctx.fillRect(x, groundY + 14, 20, 6);
    }

    // Obstacles
    for (const o of s.obstacles) {
      if (o.type === "spike") {
        ctx.fillStyle = "#cfd8dc"; ctx.strokeStyle = "#1f1f2e"; ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(o.x - o.r, o.y + o.r); ctx.lineTo(o.x, o.y - o.r); ctx.lineTo(o.x + o.r, o.y + o.r);
        ctx.closePath(); ctx.fill(); ctx.stroke();
      } else {
        ctx.fillStyle = "#6d4c41"; ctx.strokeStyle = "#3e2723"; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.roundRect(o.x - o.r, o.y - 10, o.r * 2, 20, 6); ctx.fill(); ctx.stroke();
      }
    }

    // Players
    for (let i = 0; i < s.players.length; i++) {
      const p = s.players[i];
      if (!p.alive) {
        ctx.fillStyle = "rgba(0,0,0,.6)";
        ctx.font = "bold 24px Fredoka"; ctx.textAlign = "center";
        ctx.fillText("✕", laneW * i + laneW / 2, groundY - 30);
        continue;
      }
      drawStickman(ctx, p.x, p.y - 24, 0, PLAYER_COLORS[i].hex, {
        walking: p.onGround, t: s.t + i,
      });
    }
  }, running);

  return (
    <div className="sp-canvas-wrap" style={{ background: "#80deea" }} data-testid="game-runner">
      <canvas ref={canvasRef} className="sp-canvas" />
      <Scoreboard
        playerCount={playerCount}
        scores={Array(playerCount).fill(0).map((_, i) =>
          stateRef.current?.players?.[i]?.alive ? "🏃" : "✕"
        )}
      />
      <TouchControls humanCount={humanCount} touchState={touchStateRef.current} />
    </div>
  );
}
