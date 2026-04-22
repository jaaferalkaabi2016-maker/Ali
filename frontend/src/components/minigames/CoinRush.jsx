import { useEffect, useRef, useState } from "react";
import { useCanvasGame, readPlayerInput, TouchControls, makeTouchState, Scoreboard } from "./_shared";
import { useGameLoop } from "@/lib/useGameLoop";
import { PLAYER_COLORS } from "@/lib/constants";
import { drawStickman } from "@/lib/draw";
import { drawFlag, drawBush } from "@/lib/scenery";

/**
 * Coin Rush: arena with coins spawning. Player with most coins at timeout wins.
 * 30 seconds. Gold coin = 1, silver = 3, bomb crate = steals 2 on touch.
 */
export default function CoinRush({ playerCount = 4, humanCount = 1, teamMode, onFinish }) {
  const { canvasRef, keys, consume, size } = useCanvasGame();
  const touchStateRef = useRef(makeTouchState(playerCount));
  const stateRef = useRef(null);
  const [running, setRunning] = useState(true);
  const [timeLeft, setTimeLeft] = useState(30);
  const [scoresUI, setScoresUI] = useState(Array(playerCount).fill(0));

  useEffect(() => {
    const W = size.w, H = size.h;
    stateRef.current = {
      W, H,
      players: Array.from({ length: playerCount }, (_, i) => ({
        x: 80 + ((W - 160) * i) / Math.max(1, playerCount - 1),
        y: H / 2,
        score: 0,
        team: teamMode ? (i < 2 ? 0 : 1) : i,
      })),
      coins: [],
      spawnT: 0,
      t: 0,
    };
    // Seed some coins
    for (let i = 0; i < 10; i++) spawnCoin(stateRef.current);
  }, [size.w, size.h, playerCount, teamMode]);

  useEffect(() => {
    if (!running) return;
    if (timeLeft <= 0) {
      setRunning(false);
      const s = stateRef.current;
      if (!s) return;
      const points = Array(playerCount).fill(0);
      if (teamMode) {
        const t0 = s.players[0].score + s.players[1].score;
        const t1 = (s.players[2]?.score || 0) + (s.players[3]?.score || 0);
        const win = t0 > t1 ? 0 : (t1 > t0 ? 1 : -1);
        for (let i = 0; i < playerCount; i++) {
          if (win === -1) points[i] = 1;
          else if (s.players[i].team === win) points[i] = 3;
        }
      } else {
        const ranked = s.players.map((p, i) => ({ i, v: p.score })).sort((a, b) => b.v - a.v);
        const awards = [3, 2, 1, 0];
        ranked.forEach((r, idx) => { points[r.i] = awards[idx] || 0; });
      }
      setTimeout(() => onFinish({ points }), 600);
      return;
    }
    const t = setTimeout(() => setTimeLeft(x => x - 1), 1000);
    return () => clearTimeout(t);
  }, [timeLeft, running]);

  useGameLoop((dt) => {
    const s = stateRef.current;
    if (!s) return;
    const { W, H } = s;
    s.t += dt;

    // Spawn coins
    s.spawnT -= dt;
    if (s.spawnT <= 0 && s.coins.length < 25) {
      s.spawnT = 0.5;
      spawnCoin(s);
    }

    for (let i = 0; i < s.players.length; i++) {
      const p = s.players[i];
      if (i >= humanCount) {
        // AI: go to nearest non-bomb coin
        let best = null, bd = Infinity;
        for (const c of s.coins) {
          if (c.type === "bomb") continue;
          const d = Math.hypot(c.x - p.x, c.y - p.y);
          if (d < bd) { bd = d; best = c; }
        }
        if (best) {
          const dx = best.x - p.x, dy = best.y - p.y;
          const l = Math.hypot(dx, dy) || 1;
          touchStateRef.current[i].vec.dx = dx / l * 0.9;
          touchStateRef.current[i].vec.dy = dy / l * 0.9;
        }
      }
      const inp = readPlayerInput(i, keys, consume, touchStateRef.current[i].vec, touchStateRef.current[i].act);
      const sp = inp.action ? 260 : 200;
      p.x += inp.x * sp * dt;
      p.y += inp.y * sp * dt;
      p.x = Math.max(20, Math.min(W - 20, p.x));
      p.y = Math.max(20, Math.min(H - 20, p.y));
      // Pickup
      for (const c of s.coins) {
        if (c.dead) continue;
        if (Math.hypot(c.x - p.x, c.y - p.y) < c.r + 14) {
          if (c.type === "bomb") {
            p.score = Math.max(0, p.score - 2);
          } else if (c.type === "silver") {
            p.score += 3;
          } else {
            p.score += 1;
          }
          c.dead = true;
        }
      }
    }
    s.coins = s.coins.filter(c => !c.dead);
    setScoresUI(s.players.map(p => p.score));

    // Draw
    const cv = canvasRef.current; if (!cv) return;
    cv.width = W; cv.height = H;
    const ctx = cv.getContext("2d");
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#ffd54f"); g.addColorStop(1, "#ff9800");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // Arena boundary (circus-style stripes)
    ctx.lineWidth = 8;
    const dash = 40;
    for (let side = 0; side < 4; side++) {
      for (let k = 0; k < (side % 2 === 0 ? W : H); k += dash) {
        ctx.strokeStyle = Math.floor(k / dash) % 2 === 0 ? "#d84315" : "#fff";
        ctx.beginPath();
        if (side === 0) { ctx.moveTo(k, 4); ctx.lineTo(k + dash, 4); }
        if (side === 1) { ctx.moveTo(W - 4, k); ctx.lineTo(W - 4, k + dash); }
        if (side === 2) { ctx.moveTo(k, H - 4); ctx.lineTo(k + dash, H - 4); }
        if (side === 3) { ctx.moveTo(4, k); ctx.lineTo(4, k + dash); }
        ctx.stroke();
      }
    }
    // Corner flags
    drawFlag(ctx, 30, 30, "#ff4b5c");
    drawFlag(ctx, W - 30, 30, "#4aa8ff");
    drawFlag(ctx, 30, H - 30, "#ffd23f");
    drawFlag(ctx, W - 30, H - 30, "#3ddc84");
    // Center bush decorations
    drawBush(ctx, W / 2, H / 2, 1.4);

    // Coins
    for (const c of s.coins) {
      const pulse = 1 + 0.1 * Math.sin(s.t * 6 + c.x);
      if (c.type === "bomb") {
        ctx.fillStyle = "#1f1f2e"; ctx.strokeStyle = "#000";
        ctx.beginPath(); ctx.arc(c.x, c.y, c.r * pulse, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#ff4b5c"; ctx.font = "bold 14px Fredoka"; ctx.textAlign = "center";
        ctx.fillText("X", c.x, c.y + 4);
      } else {
        ctx.fillStyle = c.type === "silver" ? "#eceff1" : "#ffca28";
        ctx.strokeStyle = "#8d6e63"; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(c.x, c.y, c.r * pulse, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = c.type === "silver" ? "#90a4ae" : "#8d6e63";
        ctx.font = "bold 12px Fredoka"; ctx.textAlign = "center";
        ctx.fillText("$", c.x, c.y + 4);
      }
    }

    // Players
    for (let i = 0; i < s.players.length; i++) {
      const p = s.players[i];
      drawStickman(ctx, p.x, p.y, 0, PLAYER_COLORS[i].hex, { walking: true, t: s.t + i });
      ctx.fillStyle = "#fff"; ctx.strokeStyle = "#000"; ctx.lineWidth = 3;
      ctx.font = "bold 14px Fredoka"; ctx.textAlign = "center";
      ctx.strokeText(`${p.score}`, p.x, p.y - 60);
      ctx.fillText(`${p.score}`, p.x, p.y - 60);
    }
  }, running);

  return (
    <div className="sp-canvas-wrap" style={{ background: "#ffb300" }} data-testid="game-coins">
      <canvas ref={canvasRef} className="sp-canvas" />
      <Scoreboard playerCount={playerCount} scores={scoresUI} label={`⏱ ${timeLeft}s`} />
      <TouchControls humanCount={humanCount} touchState={touchStateRef.current} />
    </div>
  );
}

function spawnCoin(s) {
  const roll = Math.random();
  const type = roll < 0.12 ? "bomb" : roll < 0.28 ? "silver" : "gold";
  s.coins.push({
    x: 40 + Math.random() * (s.W - 80),
    y: 40 + Math.random() * (s.H - 80),
    r: type === "silver" ? 14 : 12,
    type,
    dead: false,
  });
}
