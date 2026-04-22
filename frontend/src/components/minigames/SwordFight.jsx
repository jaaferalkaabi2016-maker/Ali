import { useEffect, useRef, useState } from "react";
import { useCanvasGame, readPlayerInput, TouchControls, makeTouchState, Scoreboard } from "./_shared";
import { useGameLoop } from "@/lib/useGameLoop";
import { PLAYER_COLORS } from "@/lib/constants";
import { drawStickman } from "@/lib/draw";
import { makeScenery, renderScenery, drawCloud, drawBird } from "@/lib/scenery";

/**
 * Side-view sword fight with gravity. Last stickman standing wins.
 * Each player has 3 HP. Swing with action key.
 */
import { driveAIBot, tickAmmo, canFire, consumeAmmo } from "./_shared";
export default function SwordFight({ playerCount = 4, humanCount = 1, teamMode, onFinish }) {
  const { canvasRef, keys, consume, size } = useCanvasGame();
  const touchStateRef = useRef(makeTouchState(playerCount));
  const stateRef = useRef(null);
  const [running, setRunning] = useState(true);

  useEffect(() => {
    const W = size.w, H = size.h;
    const groundY = H - 80;
    stateRef.current = {
      W, H, groundY,
      players: Array.from({ length: playerCount }, (_, i) => ({
        x: 100 + i * ((W - 200) / Math.max(1, playerCount - 1)),
        y: groundY,
        vx: 0, vy: 0,
        hp: 3, facing: i % 2 === 0 ? 1 : -1,
        onGround: true, swing: 0, cd: 0, hurt: 0, t: 0, team: teamMode ? (i < 2 ? 0 : 1) : i,
      })),
      platforms: [
        { x: W * 0.2, y: groundY - 120, w: 140, h: 16 },
        { x: W * 0.6, y: groundY - 120, w: 140, h: 16 },
        { x: W / 2 - 70, y: groundY - 220, w: 140, h: 16 },
      ],
      clouds: Array.from({ length: 5 }, (_, i) => ({ x: i * W / 5, y: 30 + i * 18, s: 0.8 + Math.random() * 0.5, vx: 8 + Math.random() * 10 })),
      birds: Array.from({ length: 3 }, (_, i) => ({ x: -40 - i * 100, y: 60 + i * 25, v: 30 + Math.random() * 20 })),
      bgTrees: Array.from({ length: 8 }, (_, i) => ({ x: (i + 1) * W / 9, s: 0.8 + Math.random() * 0.5 })),
      finished: false,
    };
  }, [size.w, size.h, playerCount, teamMode]);

  useGameLoop((dt) => {
    const s = stateRef.current;
    if (!s || s.finished) return;
    const { W, H, groundY, players, platforms } = s;

    for (let i = 0; i < players.length; i++) {
      const p = players[i];
      if (p.hp <= 0) continue;
      p.t += dt;
      if (i >= humanCount) {
        const enemies = players.filter((q, j) => j !== i && q.hp > 0 && (!teamMode || q.team !== p.team));
        driveAIBot(touchStateRef.current[i], p, enemies, dt);
      }
      const inp = readPlayerInput(i, keys, consume, touchStateRef.current[i].vec, touchStateRef.current[i].act);
      // Move
      p.vx = inp.x * 240;
      if (inp.x > 0.1) p.facing = 1;
      else if (inp.x < -0.1) p.facing = -1;
      // Jump via up or action
      if ((inp.y < -0.3) && p.onGround) { p.vy = -520; p.onGround = false; }
      // Gravity
      p.vy += 1400 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      // Ground
      if (p.y >= groundY) { p.y = groundY; p.vy = 0; p.onGround = true; }
      else p.onGround = false;
      // Platforms (land from above)
      for (const pl of platforms) {
        if (p.vy > 0 && p.x > pl.x && p.x < pl.x + pl.w) {
          const prevY = p.y - p.vy * dt;
          if (prevY <= pl.y && p.y >= pl.y) {
            p.y = pl.y; p.vy = 0; p.onGround = true;
          }
        }
      }
      // Bounds
      if (p.x < 20) p.x = 20;
      if (p.x > W - 20) p.x = W - 20;
      // Swing
      p.cd -= dt; p.swing -= dt; p.hurt -= dt;
      if (inp.actionEdge && p.cd <= 0) {
        p.swing = 0.25; p.cd = 0.55;
        // Hit anyone in front within range
        for (let j = 0; j < players.length; j++) {
          if (j === i) continue;
          const q = players[j];
          if (q.hp <= 0) continue;
          if (teamMode && q.team === p.team) continue;
          const dx = q.x - p.x, dy = q.y - p.y;
          if (p.facing === 1 ? dx > 0 && dx < 48 : dx < 0 && dx > -48) {
            if (Math.abs(dy) < 36) {
              q.hp -= 1; q.hurt = 0.4;
              q.vx = p.facing * 400; q.vy = -260;
            }
          }
        }
      }
    }

    // Check winners
    const aliveTeams = new Set();
    const alivePlayers = [];
    for (let i = 0; i < players.length; i++) {
      if (players[i].hp > 0) {
        aliveTeams.add(players[i].team);
        alivePlayers.push(i);
      }
    }
    if ((teamMode && aliveTeams.size <= 1) || (!teamMode && alivePlayers.length <= 1)) {
      s.finished = true;
      const points = Array(playerCount).fill(0);
      if (teamMode) {
        const winTeam = aliveTeams.values().next().value;
        for (let i = 0; i < playerCount; i++) if (players[i].team === winTeam) points[i] = 3;
      } else {
        if (alivePlayers.length === 1) points[alivePlayers[0]] = 3;
        // give half point for HP remaining
        for (let i = 0; i < playerCount; i++) points[i] += players[i].hp;
      }
      setRunning(false);
      setTimeout(() => onFinish({ points }), 800);
    }

    // Draw
    const cv = canvasRef.current; if (!cv) return;
    cv.width = W; cv.height = H;
    const ctx = cv.getContext("2d");
    // Sky gradient
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#7ec8e3"); g.addColorStop(0.7, "#b3e0ff"); g.addColorStop(1, "#ffe0b0");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // Sun
    ctx.fillStyle = "#fff176"; ctx.beginPath(); ctx.arc(W - 100, 80, 40, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "rgba(255,241,118,.3)"; ctx.beginPath(); ctx.arc(W - 100, 80, 60, 0, Math.PI * 2); ctx.fill();
    // Moving clouds
    for (const c of s.clouds) {
      c.x += c.vx * dt; if (c.x > W + 60) c.x = -60;
      drawCloud(ctx, c.x, c.y, c.s);
    }
    // Flying birds
    for (const b of s.birds) {
      b.x += b.v * dt; if (b.x > W + 40) b.x = -40;
      drawBird(ctx, b.x, b.y, performance.now() / 1000);
    }
    // Distant hills
    ctx.fillStyle = "#9ccc65";
    ctx.beginPath();
    ctx.moveTo(0, groundY);
    for (let x = 0; x < W; x += 60) ctx.lineTo(x, groundY - 40 - Math.sin(x * 0.02) * 20);
    ctx.lineTo(W, groundY); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#689f38";
    ctx.beginPath();
    ctx.moveTo(0, groundY);
    for (let x = 0; x < W; x += 80) ctx.lineTo(x, groundY - 20 - Math.cos(x * 0.03) * 14);
    ctx.lineTo(W, groundY); ctx.closePath(); ctx.fill();
    // Background trees
    const { drawTree } = require("@/lib/scenery");
    for (const tr of s.bgTrees) drawTree(ctx, tr.x, groundY - 10, tr.s);
    // Ground
    ctx.fillStyle = "#6d4c41"; ctx.fillRect(0, groundY, W, H - groundY);
    ctx.fillStyle = "#8bc34a"; ctx.fillRect(0, groundY, W, 14);
    // Grass tufts
    ctx.strokeStyle = "#558b2f"; ctx.lineWidth = 2;
    for (let x = 10; x < W; x += 18) {
      ctx.beginPath();
      ctx.moveTo(x, groundY + 4); ctx.lineTo(x + 2, groundY - 2);
      ctx.moveTo(x + 4, groundY + 4); ctx.lineTo(x + 6, groundY - 1);
      ctx.stroke();
    }

    for (const pl of platforms) {
      ctx.fillStyle = "#6d4c41"; ctx.fillRect(pl.x, pl.y, pl.w, pl.h);
      ctx.fillStyle = "#8bc34a"; ctx.fillRect(pl.x, pl.y, pl.w, 4);
      // planks
      ctx.strokeStyle = "#3e2723"; ctx.lineWidth = 1;
      for (let k = 0; k < pl.w; k += 20) { ctx.beginPath(); ctx.moveTo(pl.x + k, pl.y + 4); ctx.lineTo(pl.x + k, pl.y + pl.h); ctx.stroke(); }
    }

    for (let i = 0; i < players.length; i++) {
      const p = players[i];
      if (p.hp <= 0) continue;
      // Sword swinging scale/angle
      drawStickman(ctx, p.x, p.y - 24, 0, PLAYER_COLORS[i].hex, {
        walking: Math.abs(p.vx) > 10 && p.onGround, hurt: p.hurt > 0, t: p.t, holding: "sword",
        scale: p.facing,
      });
      // HP
      for (let h = 0; h < 3; h++) {
        ctx.fillStyle = h < p.hp ? "#ff4b5c" : "#333";
        ctx.beginPath(); ctx.arc(p.x - 12 + h * 10, p.y - 70, 4, 0, Math.PI * 2); ctx.fill();
      }
      // Swing arc effect
      if (p.swing > 0) {
        ctx.strokeStyle = "rgba(255,255,255,.8)"; ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(p.x, p.y - 24, 42, p.facing === 1 ? -0.8 : Math.PI - 0.8, p.facing === 1 ? 0.8 : Math.PI + 0.8);
        ctx.stroke();
      }
    }
  }, running);

  const scores = Array(playerCount).fill(0).map((_, i) => stateRef.current?.players?.[i]?.hp ?? 3);

  return (
    <div className="sp-canvas-wrap" style={{ background: "#9ecbe0" }} data-testid="game-sword">
      <canvas ref={canvasRef} className="sp-canvas" />
      <Scoreboard playerCount={playerCount} scores={scores} label="❤️ HP" />
      <TouchControls humanCount={humanCount} touchState={touchStateRef.current} />
    </div>
  );
}
