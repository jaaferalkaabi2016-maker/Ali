import { useEffect, useRef, useState } from "react";
import { useCanvasGame, readPlayerInput, TouchControls, makeTouchState, Scoreboard } from "./_shared";
import { useGameLoop } from "@/lib/useGameLoop";
import { PLAYER_COLORS } from "@/lib/constants";
import { drawCarSkin, drawTrailParticle } from "@/lib/draw";
import { drawTree, drawBush, drawRock, drawCloud, drawFlag } from "@/lib/scenery";
import { loadStore } from "@/lib/store";

// Build a winding/curvy racetrack from parametric curve
function makeTrack(W, H) {
  const pts = [];
  const N = 120;
  const cx = W / 2, cy = H / 2;
  const baseRx = Math.max(80, W * 0.38);
  const baseRy = Math.max(60, H * 0.34);
  for (let i = 0; i < N; i++) {
    const t = (i / N) * Math.PI * 2;
    // multi-harmonic perturbation for winding feel
    const wobble = Math.sin(t * 3) * Math.min(baseRx, baseRy) * 0.22
                 + Math.cos(t * 5) * Math.min(baseRx, baseRy) * 0.08;
    const rx = baseRx + wobble;
    const ry = baseRy + wobble * 0.8;
    pts.push({ x: cx + Math.cos(t) * rx, y: cy + Math.sin(t) * ry });
  }
  return pts;
}

// Distance from point P to segment AB (clamped)
function distToSeg(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const len2 = dx * dx + dy * dy || 1;
  let t = ((px - ax) * dx + (py - ay) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  const cx = ax + t * dx, cy = ay + t * dy;
  return { d: Math.hypot(px - cx, py - cy), t, cx, cy };
}

// Find closest segment index & param on track
function closestOnTrack(x, y, pts) {
  let best = { d: Infinity, i: 0, t: 0, cx: 0, cy: 0 };
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    const r = distToSeg(x, y, a.x, a.y, b.x, b.y);
    if (r.d < best.d) best = { d: r.d, i, t: r.t, cx: r.cx, cy: r.cy };
  }
  return best;
}

const ROAD_WIDTH = 86;

export default function CarRace({ playerCount = 4, humanCount = 1, onFinish }) {
  const { canvasRef, keys, consume, size } = useCanvasGame();
  const touchStateRef = useRef(makeTouchState(playerCount));
  const stateRef = useRef(null);
  const [running, setRunning] = useState(true);
  const [finishOrder, setFinishOrder] = useState([]);
  const finishedRef = useRef(new Set());
  const store = useRef(loadStore()).current;

  useEffect(() => {
    const W = size.w, H = size.h;
    const track = makeTrack(W, H);
    // starting segment near bottom-center of track
    const startIdx = Math.floor(track.length * 0.75);
    const startPt = track[startIdx];
    const nextPt = track[(startIdx + 1) % track.length];
    const startA = Math.atan2(nextPt.y - startPt.y, nextPt.x - startPt.x);
    stateRef.current = {
      track,
      startIdx,
      totalLaps: 3,
      cars: Array.from({ length: playerCount }, (_, i) => ({
        x: startPt.x + Math.cos(startA - Math.PI / 2) * ((i - playerCount / 2) * 18),
        y: startPt.y + Math.sin(startA - Math.PI / 2) * ((i - playerCount / 2) * 18),
        a: startA,
        speed: 0, lap: 0,
        segProgress: startIdx,
        maxProgress: startIdx,
        trail: [],
      })),
      scenery: [], // will fill below
      clouds: Array.from({ length: 5 }, (_, i) => ({ x: (i * W) / 5, y: 20 + (i % 2) * 30, s: 0.7, vx: 10 })),
      t: 0,
    };
    // place scenery outside track
    for (let attempts = 0; attempts < 80; attempts++) {
      const x = 20 + Math.random() * (W - 40);
      const y = 20 + Math.random() * (H - 40);
      const c = closestOnTrack(x, y, track);
      if (c.d > ROAD_WIDTH / 2 + 30) {
        const r = Math.random();
        if (r < 0.6) stateRef.current.scenery.push({ type: "tree", x, y, s: 0.8 + Math.random() * 0.5 });
        else if (r < 0.85) stateRef.current.scenery.push({ type: "bush", x, y, s: 0.8 });
        else stateRef.current.scenery.push({ type: "rock", x, y, s: 0.7 });
        if (stateRef.current.scenery.length >= 28) break;
      }
    }
  }, [size.w, size.h, playerCount]);

  const finish = (orderList) => {
    const awards = [3, 2, 1, 0];
    const points = Array(playerCount).fill(0);
    orderList.forEach((pi, idx) => { points[pi] = awards[idx] || 0; });
    setRunning(false);
    setTimeout(() => onFinish({ points }), 600);
  };

  useGameLoop((dt) => {
    const s = stateRef.current; if (!s) return;
    const W = size.w, H = size.h;
    s.t += dt;

    for (let i = 0; i < s.cars.length; i++) {
      if (finishedRef.current.has(i)) continue;
      const c = s.cars[i];
      // AI
      if (i >= humanCount) {
        const cur = closestOnTrack(c.x, c.y, s.track);
        const aheadIdx = (cur.i + 3) % s.track.length;
        const tg = s.track[aheadIdx];
        const ta = Math.atan2(tg.y - c.y, tg.x - c.x);
        const da = Math.atan2(Math.sin(ta - c.a), Math.cos(ta - c.a));
        // Varied AI skill: easier/harder steering precision per bot seat
        const skill = [0.5, 1.0, 1.4][i - humanCount] ?? 1.0;
        touchStateRef.current[i].vec.dx = Math.max(-1, Math.min(1, da * 1.6 * skill));
        touchStateRef.current[i].vec.dy = 0; // auto-forward handles this now
      }
      const inp = readPlayerInput(i, keys, consume, touchStateRef.current[i].vec, touchStateRef.current[i].act);
      // AUTO-FORWARD: the car always accelerates on its own (no holding up needed, no reverse)
      c.speed += 240 * dt;
      c.speed *= 0.985;
      c.speed = Math.max(60, Math.min(230, c.speed)); // minimum speed 60 (never stops, never reverses)
      // Gentler steering — only left/right on joystick matters
      c.a += inp.x * 1.8 * dt;
      let nx = c.x + Math.cos(c.a) * c.speed * dt;
      let ny = c.y + Math.sin(c.a) * c.speed * dt;
      // off-track: very mild penalty, mostly just auto-correct back to road
      const cur = closestOnTrack(nx, ny, s.track);
      if (cur.d > ROAD_WIDTH / 2) {
        c.speed *= 0.92; // gentle slowdown
        // soft auto-steer toward track center
        const pullX = cur.cx, pullY = cur.cy;
        const dx = pullX - c.x, dy = pullY - c.y;
        const l = Math.hypot(dx, dy) || 1;
        nx = c.x + Math.cos(c.a) * c.speed * dt * 0.85 + (dx / l) * 40 * dt;
        ny = c.y + Math.sin(c.a) * c.speed * dt * 0.85 + (dy / l) * 40 * dt;
      }
      c.x = nx; c.y = ny;

      // trail
      if (i === 0 && store.equippedTrail !== "none") {
        c.trail.push({ x: c.x, y: c.y, life: 1 });
        if (c.trail.length > 25) c.trail.shift();
        for (const p of c.trail) p.life -= dt * 1.6;
        c.trail = c.trail.filter(p => p.life > 0);
      }

      // lap progress: track segment index (monotonic)
      const cur2 = closestOnTrack(c.x, c.y, s.track);
      // detect crossing start line (segment index near s.startIdx)
      const prevSeg = Math.floor(c.segProgress);
      const curSeg = cur2.i;
      // monotonic progress by continuous fractional segment index
      const tlen = s.track.length;
      const prevF = c.segProgress;
      let curF = cur2.i + cur2.t;
      // unwrap wrap-around: pick representation closest to prev
      if (curF - prevF > tlen / 2) curF -= tlen;
      else if (prevF - curF > tlen / 2) curF += tlen;
      // if moving forward meaningfully
      if (curF > c.maxProgress) c.maxProgress = curF;
      c.segProgress = curF;

      // lap increment when maxProgress crosses startIdx + tlen * lapN
      const lapTarget = s.startIdx + tlen * (c.lap + 1);
      if (c.maxProgress >= lapTarget) {
        c.lap += 1;
        if (c.lap >= s.totalLaps && !finishedRef.current.has(i)) {
          finishedRef.current.add(i);
          setFinishOrder(prev => {
            const np = [...prev, i];
            if (np.length >= playerCount) {
              setTimeout(() => finish(np), 300);
            }
            return np;
          });
        }
      }
    }

    // Timeout safety: after 90s, finish with current order + rest
    if (s.t > 90 && !finishedRef.current.has(-1)) {
      finishedRef.current.add(-1);
      const known = [...finishedRef.current].filter(x => x >= 0);
      const rest = [];
      for (let k = 0; k < playerCount; k++) if (!known.includes(k)) rest.push(k);
      // sort rest by progress desc
      rest.sort((a, b) => s.cars[b].maxProgress - s.cars[a].maxProgress);
      finish([...known, ...rest]);
    }

    // DRAW
    const cv = canvasRef.current; if (!cv) return;
    cv.width = W; cv.height = H;
    const ctx = cv.getContext("2d");
    // grass
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, "#aed581"); bg.addColorStop(1, "#689f38");
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    // grass tufts texture
    ctx.fillStyle = "#558b2f";
    for (let k = 0; k < 300; k++) {
      const rx = (k * 97) % W, ry = (k * 151) % H;
      ctx.fillRect(rx, ry, 1, 3);
    }
    // clouds
    for (const c of s.clouds) {
      c.x += c.vx * dt; if (c.x > W + 60) c.x = -60;
      drawCloud(ctx, c.x, c.y, c.s);
    }
    // scenery (back layer only)
    for (const it of s.scenery) {
      if (it.type === "tree") drawTree(ctx, it.x, it.y, it.s);
      else if (it.type === "bush") drawBush(ctx, it.x, it.y, it.s);
      else if (it.type === "rock") drawRock(ctx, it.x, it.y, it.s);
    }

    // Draw road as thick stroke through track points
    ctx.strokeStyle = "#3e3e3e"; ctx.lineWidth = ROAD_WIDTH; ctx.lineJoin = "round"; ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(s.track[0].x, s.track[0].y);
    for (let i = 1; i < s.track.length; i++) ctx.lineTo(s.track[i].x, s.track[i].y);
    ctx.closePath(); ctx.stroke();
    // white edges
    ctx.strokeStyle = "#fff"; ctx.lineWidth = ROAD_WIDTH + 4;
    ctx.beginPath();
    ctx.moveTo(s.track[0].x, s.track[0].y);
    for (let i = 1; i < s.track.length; i++) ctx.lineTo(s.track[i].x, s.track[i].y);
    ctx.closePath(); ctx.stroke();
    // redraw asphalt
    ctx.strokeStyle = "#3e3e3e"; ctx.lineWidth = ROAD_WIDTH;
    ctx.beginPath();
    ctx.moveTo(s.track[0].x, s.track[0].y);
    for (let i = 1; i < s.track.length; i++) ctx.lineTo(s.track[i].x, s.track[i].y);
    ctx.closePath(); ctx.stroke();
    // dashed center
    ctx.strokeStyle = "#fdd835"; ctx.lineWidth = 3; ctx.setLineDash([18, 14]);
    ctx.beginPath();
    ctx.moveTo(s.track[0].x, s.track[0].y);
    for (let i = 1; i < s.track.length; i++) ctx.lineTo(s.track[i].x, s.track[i].y);
    ctx.closePath(); ctx.stroke();
    ctx.setLineDash([]);

    // Start/finish line at track[startIdx]
    {
      const sp = s.track[s.startIdx], np = s.track[(s.startIdx + 1) % s.track.length];
      const ax = Math.atan2(np.y - sp.y, np.x - sp.x) + Math.PI / 2;
      for (let k = 0; k < 6; k++) {
        const off = (k - 3) * 10;
        ctx.fillStyle = k % 2 === 0 ? "#fff" : "#000";
        ctx.save(); ctx.translate(sp.x + Math.cos(ax) * off, sp.y + Math.sin(ax) * off);
        ctx.rotate(ax); ctx.fillRect(-5, -4, 10, 8); ctx.restore();
      }
    }

    // Trails
    for (const c of s.cars) {
      for (const p of c.trail) drawTrailParticle(ctx, p.x, p.y, store.equippedTrail, p.life);
    }

    // Cars
    for (let i = 0; i < s.cars.length; i++) {
      const c = s.cars[i];
      // Each car gets a distinct skin for visual variety
      const skinFor = i === 0 ? (store.equippedCar || "basic") : ["basic", "sport", "monster", "rocket"][i % 4];
      drawCarSkin(ctx, c.x, c.y, c.a, PLAYER_COLORS[i].hex, skinFor);
      ctx.fillStyle = "#fff"; ctx.strokeStyle = "#000"; ctx.lineWidth = 3;
      ctx.font = "bold 12px Fredoka, sans-serif"; ctx.textAlign = "center";
      ctx.strokeText(`P${i + 1} L${c.lap + 1}/${s.totalLaps}`, c.x, c.y - 22);
      ctx.fillText(`P${i + 1} L${c.lap + 1}/${s.totalLaps}`, c.x, c.y - 22);
    }
  }, running);

  return (
    <div className="sp-canvas-wrap" style={{ background: "#689f38" }} data-testid="game-race">
      <canvas ref={canvasRef} className="sp-canvas" />
      <Scoreboard
        playerCount={playerCount}
        scores={Array(playerCount).fill(0).map((_, i) => finishOrder.includes(i) ? `✓${finishOrder.indexOf(i) + 1}` : "🏁")}
      />
      <TouchControls humanCount={humanCount} touchState={touchStateRef.current} />
    </div>
  );
}
