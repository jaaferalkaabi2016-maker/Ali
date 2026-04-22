import { useEffect, useRef, useState } from "react";
import { useCanvasGame, Scoreboard, TankButton, makeTouchState, tickAmmo, canFire, consumeAmmo, driveAIBot } from "./_shared";
import { useGameLoop } from "@/lib/useGameLoop";
import { PLAYER_COLORS, KEYMAPS } from "@/lib/constants";
import { drawTankSkin, drawTrailParticle } from "@/lib/draw";
import { makeScenery, renderScenery, drawFog, drawCloud } from "@/lib/scenery";
import { loadStore } from "@/lib/store";

/**
 * Tank Battle - special controls:
 *  - Tank rotates automatically all the time
 *  - Single BUTTON (no joystick):
 *      hold: tank stops rotating, drives forward in current direction
 *      on press edge: fires a bullet
 *  - Ammo: 5 max, +1 / 1.5s
 *  - AI bots fill remaining seats
 */
export default function TankBattle({ playerCount = 4, humanCount = 1, teamMode, onFinish }) {
  const { canvasRef, keys, consume, size } = useCanvasGame();
  const stateRef = useRef(null);
  const touchStateRef = useRef(makeTouchState(playerCount));
  const ammoRefs = useRef(Array.from({ length: playerCount }, () => ({ current: { v: 5, t: 0 } })));
  const [scoresUI, setScoresUI] = useState(Array(playerCount).fill(0));
  const [running, setRunning] = useState(true);
  const [timeLeft, setTimeLeft] = useState(45);
  const store = useRef(loadStore()).current;

  useEffect(() => {
    const W = size.w, H = size.h;
    const spawns = [
      { x: 100, y: 100 },
      { x: W - 100, y: H - 100 },
      { x: W - 100, y: 100 },
      { x: 100, y: H - 100 },
    ];
    stateRef.current = {
      tanks: Array.from({ length: playerCount }, (_, i) => ({
        ...spawns[i], a: Math.random() * Math.PI * 2, score: 0, alive: true,
        cd: 0, team: teamMode ? (i < 2 ? 0 : 1) : i,
        seed: Math.random() * 100,
        isBot: i >= humanCount,
        trail: [],
      })),
      bullets: [],
      walls: makeWalls(W, H),
      scenery: makeScenery(W, H, 42, "desert"),
      clouds: Array.from({ length: 4 }, (_, i) => ({ x: i * W / 4, y: 40 + i * 15, s: 0.8 + Math.random() * 0.6, vx: 8 + Math.random() * 10 })),
      t: 0,
    };
  }, [size.w, size.h, playerCount, humanCount, teamMode]);

  useEffect(() => {
    if (!running) return;
    if (timeLeft <= 0) { end(); return; }
    const t = setTimeout(() => setTimeLeft(x => x - 1), 1000);
    return () => clearTimeout(t);
  }, [timeLeft, running]);

  const end = () => {
    setRunning(false);
    const s = stateRef.current;
    const points = s.tanks.map(t => t.score);
    setTimeout(() => onFinish({ points }), 500);
  };

  useGameLoop((dt) => {
    const s = stateRef.current; if (!s) return;
    const W = size.w, H = size.h;
    s.t += dt;

    for (let i = 0; i < s.tanks.length; i++) {
      const t = s.tanks[i];
      if (!t.alive) continue;
      tickAmmo(ammoRefs.current[i], dt);

      let pressed = false;
      let firedEdge = false;

      if (t.isBot) {
        // Bot behavior: approach target & rotate until aimed roughly, then "press"
        const enemies = s.tanks.filter((q, j) => q.alive && j !== i && (!teamMode || q.team !== t.team));
        let nearest = null, bd = Infinity;
        for (const e of enemies) { const d = Math.hypot(e.x - t.x, e.y - t.y); if (d < bd) { bd = d; nearest = e; } }
        if (nearest) {
          // Auto-rotate (like all tanks) but bot chooses when to hold
          const dx = nearest.x - t.x, dy = nearest.y - t.y;
          const targetA = Math.atan2(dy, dx);
          const diff = Math.atan2(Math.sin(targetA - t.a), Math.cos(targetA - t.a));
          if (Math.abs(diff) < 0.25) {
            pressed = true; // drive/shoot toward target
            if (bd < 350 && canFire(ammoRefs.current[i]) && (t.cd || 0) <= 0) {
              firedEdge = true;
            }
          }
        }
      } else {
        // Human: use action key or TankButton state
        const km = KEYMAPS[i];
        const touchAct = touchStateRef.current[i].act;
        pressed = keys.current[km.action] || touchAct.pressed;
        firedEdge = consume(km.action) || touchAct.edge();
      }

      // Tank rotation & movement logic
      if (pressed) {
        // drive forward in current angle
        const spd = 180;
        const nx = t.x + Math.cos(t.a) * spd * dt;
        const ny = t.y + Math.sin(t.a) * spd * dt;
        if (!wallHit(nx, t.y, 18, s.walls) && nx > 20 && nx < W - 20) t.x = nx;
        if (!wallHit(t.x, ny, 18, s.walls) && ny > 20 && ny < H - 20) t.y = ny;
        // trail
        if (store.equippedTrail !== "none") {
          t.trail.push({ x: t.x, y: t.y, life: 1 });
          if (t.trail.length > 30) t.trail.shift();
        }
      } else {
        // auto-rotate continuously (counter + small seed offset for variety)
        t.a += (1.8 + (i * 0.1)) * dt;
      }
      if (t.cd > 0) t.cd -= dt;

      // Shoot
      if (firedEdge && t.cd <= 0 && consumeAmmo(ammoRefs.current[i])) {
        t.cd = 0.3;
        s.bullets.push({
          x: t.x + Math.cos(t.a) * 28, y: t.y + Math.sin(t.a) * 28,
          vx: Math.cos(t.a) * 520, vy: Math.sin(t.a) * 520,
          owner: i, team: t.team, life: 2.5,
        });
      }
      // decay trail
      for (const p of t.trail) p.life -= dt * 1.6;
      t.trail = t.trail.filter(p => p.life > 0);
    }

    // Bullets — fly straight, DISAPPEAR on wall/arena collision (no reflection)
    for (const b of s.bullets) {
      b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
      // out of bounds
      if (b.x < 4 || b.x > W - 4 || b.y < 4 || b.y > H - 4) { b.life = -1; continue; }
      // hit wall => disappear + spawn small spark
      let hitWall = false;
      for (const w of s.walls) {
        if (b.x > w.x && b.x < w.x + w.w && b.y > w.y && b.y < w.y + w.h) { hitWall = true; break; }
      }
      if (hitWall) { b.life = -1; continue; }
      for (let i = 0; i < s.tanks.length; i++) {
        const t = s.tanks[i];
        if (!t.alive) continue;
        if (teamMode && t.team === b.team && b.owner !== i) continue;
        if (Math.hypot(b.x - t.x, b.y - t.y) < 20) {
          t.alive = false; b.life = -1;
          if (b.owner !== i) {
            s.tanks[b.owner].score += 1;
            setScoresUI(s.tanks.map(x => x.score));
          }
          const reviveTank = t;
          setTimeout(() => {
            if (!stateRef.current) return;
            reviveTank.alive = true;
            reviveTank.x = 60 + Math.random() * (W - 120);
            reviveTank.y = 60 + Math.random() * (H - 120);
          }, 1500);
          break;
        }
      }
    }
    s.bullets = s.bullets.filter(b => b.life > 0);

    // Render
    const cv = canvasRef.current; if (!cv) return;
    cv.width = W; cv.height = H;
    const ctx = cv.getContext("2d");
    // Desert gradient background
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, "#f4d47c"); bg.addColorStop(0.6, "#e0a85c"); bg.addColorStop(1, "#c28642");
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    // sand texture dots
    ctx.fillStyle = "rgba(0,0,0,.06)";
    for (let i = 0; i < 260; i++) {
      const rx = (i * 73) % W, ry = (i * 131) % H;
      ctx.fillRect(rx, ry, 2, 2);
    }
    // moving clouds
    for (const c of s.clouds) {
      c.x += c.vx * dt; if (c.x > W + 60) c.x = -60;
      drawCloud(ctx, c.x, c.y, c.s);
    }
    // Scenery (cacti, rocks, barrels)
    renderScenery(ctx, s.scenery, s.t);
    // Walls (concrete blocks)
    for (const w of s.walls) {
      ctx.fillStyle = "#616161";
      ctx.fillRect(w.x, w.y, w.w, w.h);
      ctx.fillStyle = "#8d8d8d";
      ctx.fillRect(w.x + 3, w.y + 3, w.w - 6, w.h - 6);
      ctx.fillStyle = "#fbc02d";
      for (let k = 0; k < w.w; k += 12) ctx.fillRect(w.x + k, w.y, 6, 4);
      for (let k = 0; k < w.w; k += 12) ctx.fillRect(w.x + k, w.y + w.h - 4, 6, 4);
      ctx.strokeStyle = "#1f1f2e"; ctx.lineWidth = 2; ctx.strokeRect(w.x, w.y, w.w, w.h);
    }
    // Drifting light fog
    drawFog(ctx, W, H, s.t);

    // Trails
    for (const t of s.tanks) {
      for (const p of t.trail) {
        drawTrailParticle(ctx, p.x, p.y, store.equippedTrail, p.life);
      }
    }

    // Tanks
    for (let i = 0; i < s.tanks.length; i++) {
      const t = s.tanks[i];
      if (!t.alive) continue;
      drawTankSkin(ctx, t.x, t.y, t.a, PLAYER_COLORS[i].hex, i === 0 ? store.equippedTank : "basic");
      // Ammo bar on top of tank
      const am = ammoRefs.current[i].current;
      for (let k = 0; k < 5; k++) {
        ctx.fillStyle = k < am.v ? "#ffd23f" : "#444";
        ctx.fillRect(t.x - 12 + k * 6, t.y - 32, 4, 4);
      }
      if (t.isBot) {
        ctx.fillStyle = "#fff"; ctx.strokeStyle = "#000"; ctx.lineWidth = 2;
        ctx.font = "bold 10px Fredoka"; ctx.textAlign = "center";
        ctx.strokeText("BOT", t.x, t.y - 36);
        ctx.fillText("BOT", t.x, t.y - 36);
      }
    }

    // Bullets (glowing)
    for (const b of s.bullets) {
      ctx.shadowColor = "#ffeb3b"; ctx.shadowBlur = 12;
      ctx.fillStyle = "#fff"; ctx.beginPath();
      ctx.arc(b.x, b.y, 5, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;
    }
  }, running);

  return (
    <div className="sp-canvas-wrap" style={{ background: "#b8945c" }} data-testid="game-tank">
      <canvas ref={canvasRef} className="sp-canvas" />
      <Scoreboard playerCount={playerCount} scores={scoresUI} label={`⏱ ${timeLeft}s`} />
      {/* Only TANK BUTTONS for humans (no joysticks in tank battle) */}
      {Array.from({ length: humanCount }, (_, i) => {
        const positions = [
          { right: 30, bottom: 30 },
          { left: 30, bottom: 30 },
          { right: 30, top: 80 },
          { left: 30, top: 80 },
        ];
        return (
          <div key={i} style={{ position: "absolute", ...positions[i] }}>
            <TankBtnHuman state={touchStateRef.current[i]} color={PLAYER_COLORS[i].hex} seat={i} />
          </div>
        );
      })}
    </div>
  );
}

function TankBtnHuman({ state, color, seat }) {
  return <TankButton state={state} color={color} seat={seat} />;
}

function makeWalls(W, H) {
  return [
    { x: W / 2 - 20, y: 80, w: 40, h: 140 },
    { x: W / 2 - 20, y: H - 220, w: 40, h: 140 },
    { x: 160, y: H / 2 - 20, w: 140, h: 40 },
    { x: W - 300, y: H / 2 - 20, w: 140, h: 40 },
    { x: W / 2 - 80, y: H / 2 - 80, w: 160, h: 160 },
  ];
}
function wallHit(x, y, r, walls) {
  for (const w of walls) {
    if (x + r > w.x && x - r < w.x + w.w && y + r > w.y && y - r < w.y + w.h) return true;
  }
  return false;
}
