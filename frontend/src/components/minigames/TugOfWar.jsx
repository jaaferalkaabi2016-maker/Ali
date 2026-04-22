import { useEffect, useRef, useState } from "react";
import { useKeyboard } from "@/lib/useKeyboard";
import { useGameLoop } from "@/lib/useGameLoop";
import { PLAYER_COLORS, KEYMAPS } from "@/lib/constants";
import { drawStickman } from "@/lib/draw";
import { TouchControls, makeTouchState, Scoreboard } from "./_shared";

/**
 * Tug of War:
 * - All players must mash their action button (space/enter/etc.) alternately or tap-action.
 * - Rope position shifts toward the side pressing fastest.
 * - In team mode, teams combine.
 * - In FFA, each player on their own side? For simplicity, 2 players = head-to-head; 3 or 4 = 1v1v1 pulling a central flag? 
 *   -> We'll implement multi-directional: the flag moves toward the player with highest sustained rate.
 */
export default function TugOfWar({ playerCount = 4, humanCount = 1, teamMode, onFinish }) {
  const { keys, consume } = useKeyboard();
  const touchStateRef = useRef(makeTouchState(playerCount));
  const [running, setRunning] = useState(true);
  const stateRef = useRef({
    pull: Array(playerCount).fill(0),    // current pull power (decays)
    total: Array(playerCount).fill(0),   // cumulative taps
    flag: 0.5,                           // 0..1 position (0.5 = center). For team mode: team0 pulls left, team1 right
    timeLeft: 15,
    finished: false,
    W: 900, H: 500,
  });

  const [, force] = useState(0);

  useEffect(() => {
    const onResize = () => {
      stateRef.current.W = Math.min(window.innerWidth - 16, 1100);
      stateRef.current.H = Math.min(window.innerHeight - 16, 700);
      force(x => x + 1);
    };
    onResize();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  useEffect(() => {
    if (!running) return;
    const iv = setInterval(() => {
      stateRef.current.timeLeft -= 1;
      if (stateRef.current.timeLeft <= 0) end();
      force(x => x + 1);
    }, 1000);
    return () => clearInterval(iv);
  }, [running]);

  const end = () => {
    if (stateRef.current.finished) return;
    stateRef.current.finished = true;
    setRunning(false);
    const s = stateRef.current;
    const points = Array(playerCount).fill(0);
    if (teamMode) {
      const winTeam = s.flag < 0.5 ? 0 : 1;
      for (let i = 0; i < playerCount; i++) {
        if ((i < 2 ? 0 : 1) === winTeam) points[i] = 3;
      }
    } else {
      // rank by total taps
      const ranked = [...s.total].map((t, i) => ({ t, i })).sort((a, b) => b.t - a.t);
      const awards = [3, 2, 1, 0];
      ranked.forEach((r, idx) => { points[r.i] = awards[idx] || 0; });
    }
    setTimeout(() => onFinish({ points }), 1200);
  };

  const canvasRef = useRef(null);

  useGameLoop((dt) => {
    const s = stateRef.current;
    if (s.finished) return;

    for (let i = 0; i < playerCount; i++) {
      const km = KEYMAPS[i];
      let edge = false;
      if (i < humanCount) {
        edge = consume(km.action) || touchStateRef.current[i].act.edge();
      } else {
        // AI: taps randomly 4-7 times per second
        s._aiTick = s._aiTick || Array(playerCount).fill(0);
        s._aiTick[i] -= dt;
        if (s._aiTick[i] <= 0) { edge = true; s._aiTick[i] = 0.12 + Math.random() * 0.15; }
      }
      if (edge) { s.pull[i] += 1; s.total[i] += 1; }
      s.pull[i] *= Math.pow(0.2, dt);
    }

    if (teamMode) {
      const t0 = (s.pull[0] || 0) + (s.pull[1] || 0);
      const t1 = (s.pull[2] || 0) + (s.pull[3] || 0);
      s.flag += (t1 - t0) * 0.004;
    } else {
      // flag moves toward whoever leads in pull (avg of others subtracted)
      const avg = s.pull.reduce((a, b) => a + b, 0) / playerCount;
      // For visualization, single scalar: first player leftward, last rightward
      let bias = 0;
      for (let i = 0; i < playerCount; i++) {
        const pos = i / (playerCount - 1 || 1);
        bias += (s.pull[i] - avg) * (pos - 0.5);
      }
      s.flag += bias * 0.004;
    }
    s.flag = Math.max(0, Math.min(1, s.flag));

    if (s.flag <= 0.02 || s.flag >= 0.98) end();

    // draw
    const cv = canvasRef.current; if (!cv) return;
    const W = s.W, H = s.H;
    cv.width = W; cv.height = H;
    const ctx = cv.getContext("2d");
    const gr = ctx.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, "#ffd580"); gr.addColorStop(1, "#f4a460");
    ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);

    // ground
    ctx.fillStyle = "#8d5524"; ctx.fillRect(0, H - 100, W, 100);
    // pit in middle
    ctx.fillStyle = "#3e2723";
    ctx.beginPath(); ctx.moveTo(W / 2 - 60, H - 100); ctx.lineTo(W / 2, H - 60); ctx.lineTo(W / 2 + 60, H - 100); ctx.closePath(); ctx.fill();

    // Rope
    const ropeY = H - 180;
    ctx.strokeStyle = "#8d6e63"; ctx.lineWidth = 8; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(60, ropeY); ctx.lineTo(W - 60, ropeY); ctx.stroke();

    // Flag (knot)
    const flagX = 60 + (W - 120) * s.flag;
    ctx.fillStyle = "#ff4b5c"; ctx.strokeStyle = "#1f1f2e"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(flagX, ropeY, 14, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#fff"; ctx.font = "bold 12px Fredoka"; ctx.textAlign = "center";
    ctx.fillText("⚐", flagX, ropeY + 4);

    // Players positioned around rope
    const t = performance.now() / 1000;
    if (teamMode) {
      // team 0 on left (p0,p1), team 1 on right (p2,p3)
      const positions = [
        { x: 150, y: ropeY + 20 },
        { x: 220, y: ropeY + 20 },
        { x: W - 150, y: ropeY + 20 },
        { x: W - 220, y: ropeY + 20 },
      ];
      for (let i = 0; i < playerCount; i++) {
        const p = positions[i];
        drawStickman(ctx, p.x, p.y, 0, PLAYER_COLORS[i].hex, {
          walking: s.pull[i] > 0.5, t: t + i, scale: i < 2 ? 1 : -1,
        });
      }
    } else {
      const spread = Math.min(playerCount, 4);
      for (let i = 0; i < playerCount; i++) {
        const xPos = 120 + i * ((W - 240) / Math.max(1, playerCount - 1));
        drawStickman(ctx, xPos, ropeY + 20, 0, PLAYER_COLORS[i].hex, {
          walking: s.pull[i] > 0.5, t: t + i,
          scale: i < playerCount / 2 ? 1 : -1,
        });
      }
    }

    // Indicators & tap counts
    ctx.font = "bold 16px Fredoka"; ctx.textAlign = "center";
    for (let i = 0; i < playerCount; i++) {
      const xPos = 120 + i * ((W - 240) / Math.max(1, playerCount - 1));
      ctx.fillStyle = "#fff"; ctx.strokeStyle = "#000"; ctx.lineWidth = 3;
      ctx.strokeText(`${s.total[i]}`, xPos, ropeY - 40);
      ctx.fillText(`${s.total[i]}`, xPos, ropeY - 40);
    }

    ctx.fillStyle = "#1f1f2e";
    ctx.font = "bold 28px Fredoka"; ctx.textAlign = "center";
    ctx.fillText(`⏱ ${s.timeLeft}s — اضغط زر الأكشن بسرعة!`, W / 2, 60);
  }, running);

  return (
    <div className="sp-canvas-wrap" style={{ background: "#f4a460" }} data-testid="game-tug">
      <canvas ref={canvasRef} className="sp-canvas" />
      <TouchControls humanCount={humanCount} touchState={touchStateRef.current} />
    </div>
  );
}
