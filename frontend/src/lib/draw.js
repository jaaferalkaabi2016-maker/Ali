// Enhanced vehicle skins with VISUALLY DISTINCT shapes (not just colors).
import { drawGlowStick as _g } from "./_glow_helpers_inline";
export { drawGlowStick, drawGlowStick as drawStickman, drawTrailParticle } from "./_glow_helpers_inline";

function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  let r = (n >> 16) + amt, g = ((n >> 8) & 0xff) + amt, b = (n & 0xff) + amt;
  r = Math.max(0, Math.min(255, r));
  g = Math.max(0, Math.min(255, g));
  b = Math.max(0, Math.min(255, b));
  return "#" + ((r << 16) | (g << 8) | b).toString(16).padStart(6, "0");
}

// Polyfill roundRect (safe re-run)
if (typeof CanvasRenderingContext2D !== "undefined" && !CanvasRenderingContext2D.prototype.roundRect) {
  CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
    if (typeof r === "number") r = [r, r, r, r];
    this.beginPath();
    this.moveTo(x + r[0], y);
    this.arcTo(x + w, y, x + w, y + h, r[1]);
    this.arcTo(x + w, y + h, x, y + h, r[2]);
    this.arcTo(x, y + h, x, y, r[3]);
    this.arcTo(x, y, x + w, y, r[0]);
    this.closePath(); return this;
  };
}

/**
 * CARS with distinct silhouettes:
 *   basic   : sedan (rounded rectangle with standard windows)
 *   sport   : sleek aerodynamic with rear spoiler & pointed nose
 *   monster : wide body with huge exposed wheels
 *   rocket  : rocket-shaped with triangle nose + flame jets
 */
export function drawCarSkin(ctx, x, y, a, color, skin = "basic") {
  ctx.save(); ctx.translate(x, y); ctx.rotate(a);

  if (skin === "sport") {
    // low aerodynamic wedge
    ctx.fillStyle = "#1f1f2e";
    ctx.fillRect(-16, -11, 5, 22); ctx.fillRect(11, -11, 5, 22);
    ctx.fillStyle = color; ctx.strokeStyle = "#1f1f2e"; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-18, -6); ctx.lineTo(-6, -9); ctx.lineTo(16, -4);
    ctx.lineTo(20, 0); ctx.lineTo(16, 4); ctx.lineTo(-6, 9); ctx.lineTo(-18, 6);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    // rear spoiler
    ctx.fillStyle = "#1f1f2e";
    ctx.fillRect(-22, -10, 4, 20);
    // tinted windshield
    ctx.fillStyle = "rgba(0,0,0,.6)";
    ctx.beginPath();
    ctx.moveTo(-2, -7); ctx.lineTo(10, -3); ctx.lineTo(10, 3); ctx.lineTo(-2, 7); ctx.closePath(); ctx.fill();
    // racing stripes
    ctx.fillStyle = "#fff";
    ctx.fillRect(-18, -1.5, 35, 1);
    ctx.fillRect(-18, 0.5, 35, 1);

  } else if (skin === "monster") {
    // massive wheels sticking out
    ctx.fillStyle = "#1f1f2e";
    ctx.beginPath(); ctx.arc(-16, -14, 10, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(16, -14, 10, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(-16, 14, 10, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(16, 14, 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ffd23f";
    ctx.beginPath(); ctx.arc(-16, -14, 4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(16, -14, 4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(-16, 14, 4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(16, 14, 4, 0, Math.PI * 2); ctx.fill();
    // chunky body
    ctx.fillStyle = color; ctx.strokeStyle = "#1f1f2e"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(-16, -11, 32, 22, 4); ctx.fill(); ctx.stroke();
    // grill
    ctx.fillStyle = "#1f1f2e";
    for (let k = 0; k < 5; k++) ctx.fillRect(14, -8 + k * 4, 4, 2);
    // window
    ctx.fillStyle = "#b3e5fc";
    ctx.fillRect(-2, -6, 10, 12); ctx.strokeRect(-2, -6, 10, 12);

  } else if (skin === "rocket") {
    // pointed rocket nose
    ctx.fillStyle = "#1f1f2e";
    ctx.fillRect(-18, -10, 5, 20); ctx.fillRect(10, -10, 5, 20);
    ctx.fillStyle = color; ctx.strokeStyle = "#1f1f2e"; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-20, -8); ctx.lineTo(8, -8); ctx.lineTo(24, 0);
    ctx.lineTo(8, 8); ctx.lineTo(-20, 8);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    // cockpit bubble
    ctx.fillStyle = "#e040fb";
    ctx.beginPath(); ctx.arc(4, 0, 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // flame jets at the back
    ctx.fillStyle = "#ffab00";
    ctx.beginPath();
    ctx.moveTo(-20, -4); ctx.lineTo(-28, 0); ctx.lineTo(-20, 4); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#ff6d00";
    ctx.beginPath();
    ctx.moveTo(-20, -2); ctx.lineTo(-24, 0); ctx.lineTo(-20, 2); ctx.closePath(); ctx.fill();

  } else {
    // BASIC sedan
    ctx.fillStyle = "#1f1f2e";
    ctx.fillRect(-16, -12, 5, 24); ctx.fillRect(11, -12, 5, 24);
    ctx.fillStyle = color; ctx.strokeStyle = "#1f1f2e"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(-16, -10, 32, 20, 5); ctx.fill(); ctx.stroke();
    // two windows
    ctx.fillStyle = "#90caf9";
    ctx.fillRect(-6, -8, 6, 16);
    ctx.fillRect(2, -8, 6, 16);
    ctx.strokeRect(-6, -8, 6, 16);
    ctx.strokeRect(2, -8, 6, 16);
    // headlights
    ctx.fillStyle = "#fff59d";
    ctx.fillRect(14, -8, 3, 4); ctx.fillRect(14, 4, 3, 4);
  }
  ctx.restore();
}

/**
 * TANKS with distinct silhouettes:
 *   basic  : classic army tank
 *   heavy  : wide hull with double barrel
 *   sniper : narrow hull with very long barrel
 *   nuke   : hexagonal hull with huge cannon + missile pods
 */
export function drawTankSkin(ctx, x, y, a, color, skin = "basic") {
  ctx.save(); ctx.translate(x, y); ctx.rotate(a);

  if (skin === "heavy") {
    // wide tracks
    ctx.fillStyle = "#1f1f2e";
    ctx.fillRect(-22, -18, 7, 36); ctx.fillRect(15, -18, 7, 36);
    // track treads pattern
    ctx.fillStyle = "#424242";
    for (let k = -16; k < 18; k += 6) { ctx.fillRect(-21, k, 5, 3); ctx.fillRect(16, k, 5, 3); }
    // hull
    ctx.fillStyle = color; ctx.strokeStyle = "#1f1f2e"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(-18, -14, 36, 28, 3); ctx.fill(); ctx.stroke();
    // turret (hexagonal)
    ctx.fillStyle = shade(color, -30);
    ctx.beginPath();
    ctx.moveTo(-8, -6); ctx.lineTo(0, -10); ctx.lineTo(8, -6);
    ctx.lineTo(8, 6); ctx.lineTo(0, 10); ctx.lineTo(-8, 6); ctx.closePath();
    ctx.fill(); ctx.stroke();
    // DOUBLE barrel
    ctx.fillStyle = "#37474f";
    ctx.fillRect(0, -7, 32, 5); ctx.strokeRect(0, -7, 32, 5);
    ctx.fillRect(0, 2, 32, 5); ctx.strokeRect(0, 2, 32, 5);

  } else if (skin === "sniper") {
    // narrow profile
    ctx.fillStyle = "#1f1f2e";
    ctx.fillRect(-18, -13, 5, 26); ctx.fillRect(13, -13, 5, 26);
    ctx.fillStyle = color; ctx.strokeStyle = "#1f1f2e"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(-16, -10, 32, 20, 4); ctx.fill(); ctx.stroke();
    // sleek turret
    ctx.fillStyle = shade(color, -30);
    ctx.beginPath(); ctx.arc(0, 0, 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // VERY LONG barrel
    ctx.fillStyle = "#263238";
    ctx.fillRect(0, -2, 44, 4); ctx.strokeRect(0, -2, 44, 4);
    ctx.fillStyle = "#ff4b5c"; // scope
    ctx.beginPath(); ctx.arc(-4, -3, 2, 0, Math.PI * 2); ctx.fill();

  } else if (skin === "nuke") {
    // hexagonal mega hull
    ctx.fillStyle = "#1f1f2e";
    ctx.fillRect(-22, -16, 6, 32); ctx.fillRect(16, -16, 6, 32);
    ctx.fillStyle = color; ctx.strokeStyle = "#1f1f2e"; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-18, -10); ctx.lineTo(-12, -14); ctx.lineTo(12, -14);
    ctx.lineTo(18, -10); ctx.lineTo(18, 10); ctx.lineTo(12, 14);
    ctx.lineTo(-12, 14); ctx.lineTo(-18, 10); ctx.closePath();
    ctx.fill(); ctx.stroke();
    // missile pods
    ctx.fillStyle = "#d32f2f";
    ctx.fillRect(-14, -16, 6, 4); ctx.strokeRect(-14, -16, 6, 4);
    ctx.fillRect(-14, 12, 6, 4); ctx.strokeRect(-14, 12, 6, 4);
    // huge cannon with muzzle brake
    ctx.fillStyle = "#263238";
    ctx.fillRect(0, -5, 30, 10); ctx.strokeRect(0, -5, 30, 10);
    ctx.fillStyle = "#37474f";
    ctx.fillRect(26, -7, 8, 14); ctx.strokeRect(26, -7, 8, 14);
    // radioactive symbol on hull
    ctx.fillStyle = "#ffeb3b";
    ctx.beginPath(); ctx.arc(0, 0, 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#000";
    for (let k = 0; k < 3; k++) {
      const an = (k / 3) * Math.PI * 2 - Math.PI / 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(an) * 4, Math.sin(an) * 4);
      ctx.lineTo(Math.cos(an + 0.5) * 4, Math.sin(an + 0.5) * 4);
      ctx.closePath(); ctx.fill();
    }

  } else {
    // BASIC classic tank
    ctx.fillStyle = "#1f1f2e";
    ctx.fillRect(-18, -14, 5, 28); ctx.fillRect(13, -14, 5, 28);
    ctx.fillStyle = "#424242";
    for (let k = -12; k < 14; k += 5) { ctx.fillRect(-17, k, 3, 3); ctx.fillRect(14, k, 3, 3); }
    ctx.fillStyle = color; ctx.strokeStyle = "#1f1f2e"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(-16, -12, 32, 24, 4); ctx.fill(); ctx.stroke();
    ctx.fillStyle = shade(color, -30);
    ctx.beginPath(); ctx.arc(0, 0, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#263238";
    ctx.fillRect(0, -3, 26, 6); ctx.strokeRect(0, -3, 26, 6);
    // star emblem
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.arc(-6, -6, 2, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}
