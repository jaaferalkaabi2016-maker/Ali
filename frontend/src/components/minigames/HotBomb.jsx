import { useEffect, useRef, useState } from "react";
import { useCanvasGame, readPlayerInput, TouchControls, makeTouchState, Scoreboard } from "./_shared";
import { useGameLoop } from "@/lib/useGameLoop";
import { PLAYER_COLORS } from "@/lib/constants";
import { drawStickman } from "@/lib/draw";
import { drawRock, drawBarrel } from "@/lib/scenery";

/**
 * Hot Bomb: Players move in arena. One player holds the bomb (fuse counting down).
 * Touch another player with bomb to pass it. When fuse hits 0, holder explodes (-1 life).
 * Repeat until one left.
 */
import { driveAIBot } from "./_shared";
export default function HotBomb({ playerCount = 4, humanCount = 1, teamMode, onFinish }) {
  const { canvasRef, keys, consume, size } = useCanvasGame();
  const touchStateRef = useRef(makeTouchState(playerCount));
  const stateRef = useRef(null);
  const [running, setRunning] = useState(true);

  useEffect(() => {
    const W = size.w, H = size.h;
    stateRef.current = {
      W, H,
      players: Array.from({ length: playerCount }, (_, i) => ({
        x: W / 2 + Math.cos((i / playerCount) * Math.PI * 2) * 200,
        y: H / 2 + Math.sin((i / playerCount) * Math.PI * 2) * 150,
        alive: true, lives: 2, hurt: 0,
        team: teamMode ? (i < 2 ? 0 : 1) : i,
      })),
      bombHolder: Math.floor(Math.random() * playerCount),
      fuse: 8,
      passCD: 0,
      round: 1,
      finished: false,
      t: 0,
    };
  }, [size.w, size.h, playerCount, teamMode]);

  useGameLoop((dt) => {
    const s = stateRef.current;
    if (!s || s.finished) return;
    const { W, H } = s;
    s.t += dt;
    s.fuse -= dt;
    s.passCD -= dt;

    // Move players
    for (let i = 0; i < s.players.length; i++) {
      const p = s.players[i];
      if (!p.alive) continue;
      if (i >= humanCount) {
        if (i === s.bombHolder) {
          // chase nearest non-teammate to pass bomb
          const targets = s.players.filter((q, j) => j !== i && q.alive && (!teamMode || q.team !== p.team));
          driveAIBot(touchStateRef.current[i], p, targets, dt);
        } else {
          // flee holder
          const h = s.players[s.bombHolder];
          if (h && h.alive) {
            const dx = p.x - h.x, dy = p.y - h.y;
            const l = Math.hypot(dx, dy) || 1;
            touchStateRef.current[i].vec.dx = dx / l;
            touchStateRef.current[i].vec.dy = dy / l;
          }
        }
      }
      const inp = readPlayerInput(i, keys, consume, touchStateRef.current[i].vec, touchStateRef.current[i].act);
      const speed = i === s.bombHolder ? 210 : 180;
      p.x += inp.x * speed * dt;
      p.y += inp.y * speed * dt;
      p.x = Math.max(24, Math.min(W - 24, p.x));
      p.y = Math.max(24, Math.min(H - 24, p.y));
      if (p.hurt > 0) p.hurt -= dt;
    }

    // Pass bomb on contact
    if (s.passCD <= 0) {
      const holder = s.players[s.bombHolder];
      if (holder.alive) {
        for (let j = 0; j < s.players.length; j++) {
          if (j === s.bombHolder) continue;
          const q = s.players[j];
          if (!q.alive) continue;
          if (teamMode && q.team === holder.team) continue; // can't pass to teammate? Actually in team mode we should pass to enemies. Good.
          if (Math.hypot(holder.x - q.x, holder.y - q.y) < 42) {
            s.bombHolder = j;
            s.passCD = 0.4;
            break;
          }
        }
      }
    }

    // Fuse expired
    if (s.fuse <= 0) {
      const h = s.players[s.bombHolder];
      if (h.alive) {
        h.lives -= 1;
        h.hurt = 0.8;
        if (h.lives <= 0) h.alive = false;
      }
      // Check end
      const aliveTeams = new Set();
      const alivePs = [];
      for (let i = 0; i < playerCount; i++) {
        if (s.players[i].alive) { aliveTeams.add(s.players[i].team); alivePs.push(i); }
      }
      if ((teamMode && aliveTeams.size <= 1) || (!teamMode && alivePs.length <= 1)) {
        s.finished = true;
        setRunning(false);
        const points = Array(playerCount).fill(0);
        if (teamMode) {
          const winTeam = aliveTeams.values().next().value;
          for (let i = 0; i < playerCount; i++) if (s.players[i].team === winTeam) points[i] = 3;
        } else {
          if (alivePs.length) points[alivePs[0]] = 3;
          for (let i = 0; i < playerCount; i++) points[i] += Math.max(0, s.players[i].lives);
        }
        setTimeout(() => onFinish({ points }), 800);
      } else {
        // Next round: reset bomb to a random alive player
        const pool = alivePs.length ? alivePs : [0];
        s.bombHolder = pool[Math.floor(Math.random() * pool.length)];
        s.fuse = Math.max(4, 8 - s.round);
        s.round += 1;
      }
    }

    // Draw
    const cv = canvasRef.current; if (!cv) return;
    cv.width = W; cv.height = H;
    const ctx = cv.getContext("2d");
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#ffab40"); g.addColorStop(1, "#ff6f00");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // Arena floor pattern
    ctx.fillStyle = "rgba(0,0,0,.1)";
    for (let y = 0; y < H; y += 30) for (let x = (y / 30) % 2 ? 0 : 15; x < W; x += 30) {
      ctx.fillRect(x, y, 15, 15);
    }
    // Scattered rocks and barrels for atmosphere
    drawRock(ctx, 120, 150, 1); drawRock(ctx, W - 120, 180, 0.9);
    drawRock(ctx, W / 2 - 40, H - 100, 1.2); drawRock(ctx, 200, H - 80, 0.8);
    drawBarrel(ctx, 300, H / 2); drawBarrel(ctx, W - 300, H / 2);
    // Danger zone rings (decorative)
    ctx.strokeStyle = "rgba(255,255,255,.2)"; ctx.lineWidth = 3;
    for (let r = 60; r < 400; r += 80) {
      ctx.beginPath(); ctx.arc(W / 2, H / 2, r, 0, Math.PI * 2); ctx.stroke();
    }

    // Players
    for (let i = 0; i < s.players.length; i++) {
      const p = s.players[i];
      if (!p.alive) {
        ctx.fillStyle = "rgba(0,0,0,.6)"; ctx.font = "bold 28px Fredoka";
        ctx.textAlign = "center";
        ctx.fillText("✕", p.x, p.y);
        continue;
      }
      drawStickman(ctx, p.x, p.y, 0, PLAYER_COLORS[i].hex, {
        walking: true, t: s.t + i, hurt: p.hurt > 0,
        holding: i === s.bombHolder ? "bomb" : null,
      });
      // Lives
      for (let l = 0; l < 2; l++) {
        ctx.fillStyle = l < p.lives ? "#ff4b5c" : "#333";
        ctx.beginPath(); ctx.arc(p.x - 8 + l * 10, p.y - 62, 4, 0, Math.PI * 2); ctx.fill();
      }
      // Bomb indicator
      if (i === s.bombHolder) {
        const pulse = 1 + 0.3 * Math.sin(s.t * 20);
        ctx.strokeStyle = "#ff0"; ctx.lineWidth = 3 * pulse;
        ctx.beginPath(); ctx.arc(p.x, p.y - 24, 40, 0, Math.PI * 2); ctx.stroke();
      }
    }

    // Fuse
    ctx.fillStyle = "#fff"; ctx.strokeStyle = "#000"; ctx.lineWidth = 4;
    ctx.font = "bold 48px Fredoka"; ctx.textAlign = "center";
    const fuseTxt = s.fuse > 0 ? `💣 ${s.fuse.toFixed(1)}s` : "💥 BOOM!";
    ctx.strokeText(fuseTxt, W / 2, 60);
    ctx.fillText(fuseTxt, W / 2, 60);
  }, running);

  return (
    <div className="sp-canvas-wrap" style={{ background: "#ff6f00" }} data-testid="game-bomb">
      <canvas ref={canvasRef} className="sp-canvas" />
      <Scoreboard
        playerCount={playerCount}
        scores={Array(playerCount).fill(0).map((_, i) =>
          stateRef.current?.players?.[i]?.lives ?? "–"
        )}
      />
      <TouchControls humanCount={humanCount} touchState={touchStateRef.current} />
    </div>
  );
}
