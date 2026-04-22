// Glowing stickman. Accepts either (ctx, x, y, color, opts) OR (ctx, x, y, angle, color, opts) for compatibility.
export function drawGlowStick(ctx, x, y, a, b, c) {
  let color, opts;
  if (typeof a === "string") { color = a; opts = b || {}; }
  else { color = b; opts = c || {}; } // ignore angle number
  const { t = 0, walking = false, scale = 1, holding = null, hurt = false, facing = 0 } = opts;
  ctx.save();
  ctx.translate(x, y);
  if (scale !== 1) ctx.scale(scale, 1);

  // Outer glow aura
  const g = ctx.createRadialGradient(0, 0, 6, 0, 0, 50);
  g.addColorStop(0, color + "bb");
  g.addColorStop(0.5, color + "44");
  g.addColorStop(1, color + "00");
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(0, 0, 50, 0, Math.PI * 2); ctx.fill();

  // Ground shadow
  ctx.fillStyle = "rgba(0,0,0,.4)";
  ctx.beginPath(); ctx.ellipse(0, 28, 16, 5, 0, 0, Math.PI * 2); ctx.fill();

  const legSwing = walking ? Math.sin(t * 14) * 8 : 0;
  const armSwing = walking ? Math.cos(t * 14) * 7 : 0;

  // Inner solid color + lighter highlight for "glow body" feel
  const bodyFill = color;
  const lineCol = shade(color, 35);

  // Legs (stick lines)
  ctx.strokeStyle = bodyFill; ctx.lineWidth = 6; ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-5, 8); ctx.lineTo(-5 + legSwing, 26);
  ctx.moveTo(5, 8); ctx.lineTo(5 - legSwing, 26);
  ctx.stroke();

  // Torso (rounded rectangle, "body")
  ctx.fillStyle = bodyFill;
  ctx.beginPath(); ctx.roundRect(-10, -10, 20, 20, 7); ctx.fill();
  // Inner highlight
  ctx.fillStyle = lineCol + "aa";
  ctx.beginPath(); ctx.roundRect(-8, -8, 6, 14, 3); ctx.fill();

  // Arms
  ctx.strokeStyle = bodyFill; ctx.lineWidth = 6; ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-10, -4); ctx.lineTo(-18 - armSwing, 6);
  ctx.moveTo(10, -4); ctx.lineTo(18 + armSwing, 6);
  ctx.stroke();

  // Weapon in right hand
  if (holding === "sword") {
    ctx.strokeStyle = "#e0f7fa"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(18, 6); ctx.lineTo(34, -12); ctx.stroke();
    ctx.strokeStyle = "#5d4037"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(16, 8); ctx.lineTo(22, 2); ctx.stroke();
  } else if (holding === "bow") {
    ctx.strokeStyle = "#fff"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(20, 0, 12, -Math.PI / 2, Math.PI / 2); ctx.stroke();
    ctx.strokeStyle = "#ffffff88";
    ctx.beginPath(); ctx.moveTo(20, -12); ctx.lineTo(20, 12); ctx.stroke();
  } else if (holding === "bomb") {
    ctx.fillStyle = "#1f1f2e";
    ctx.beginPath(); ctx.arc(18, 8, 7, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#ff6e00"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(22, 2); ctx.lineTo(26, -4); ctx.stroke();
  }

  // Head (circle, bigger for chibi feel)
  ctx.fillStyle = bodyFill;
  ctx.beginPath(); ctx.arc(0, -20, 12, 0, Math.PI * 2); ctx.fill();
  // Head highlight (glow spot)
  ctx.fillStyle = "#ffffff55";
  ctx.beginPath(); ctx.arc(-3, -23, 4, 0, Math.PI * 2); ctx.fill();

  // Angry white eyes
  ctx.fillStyle = "#fff";
  ctx.save();
  ctx.translate(0, -20);
  ctx.rotate(facing * 0.1);
  ctx.beginPath();
  ctx.ellipse(-4, -1, 3.2, 2.2, -0.35, 0, Math.PI * 2);
  ctx.ellipse(4, -1, 3.2, 2.2, 0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  if (hurt) {
    ctx.strokeStyle = "#fff"; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(-4, -14); ctx.lineTo(4, -14); ctx.stroke();
  }

  ctx.restore();
}

function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  let r = (n >> 16) + amt, g = ((n >> 8) & 0xff) + amt, b = (n & 0xff) + amt;
  r = Math.max(0, Math.min(255, r));
  g = Math.max(0, Math.min(255, g));
  b = Math.max(0, Math.min(255, b));
  return "#" + ((r << 16) | (g << 8) | b).toString(16).padStart(6, "0");
}

// Draw a trail particle at (x,y)
export function drawTrailParticle(ctx, x, y, type, life) {
  const alpha = Math.max(0, life);
  if (type === "fire") {
    ctx.fillStyle = `rgba(255,${80 + 100 * alpha},0,${alpha})`;
    ctx.beginPath(); ctx.arc(x, y, 6 * alpha + 2, 0, Math.PI * 2); ctx.fill();
  } else if (type === "ice") {
    ctx.fillStyle = `rgba(130,220,255,${alpha})`;
    ctx.beginPath(); ctx.arc(x, y, 5 * alpha + 2, 0, Math.PI * 2); ctx.fill();
  } else if (type === "sparkle") {
    ctx.fillStyle = `rgba(255,255,120,${alpha})`;
    ctx.fillRect(x - 2, y - 2, 4, 4);
  } else if (type === "rainbow") {
    const hue = ((performance.now() / 10) + x) % 360;
    ctx.fillStyle = `hsla(${hue},90%,60%,${alpha})`;
    ctx.beginPath(); ctx.arc(x, y, 6 * alpha + 2, 0, Math.PI * 2); ctx.fill();
  }
}

// Polyfill roundRect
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

export { drawGlowStick as drawStickman };

// Car shape renderer by skin id
export function drawCarSkin(ctx, x, y, a, color, skin = "basic") {
  ctx.save(); ctx.translate(x, y); ctx.rotate(a);
  const params = {
    basic:   { w: 32, h: 18, accent: "#fff", tip: 0 },
    sport:   { w: 38, h: 16, accent: "#000", tip: 6 },
    monster: { w: 34, h: 24, accent: "#222", tip: 0 },
    rocket:  { w: 42, h: 14, accent: "#f0f", tip: 10 },
  }[skin] || { w: 32, h: 18, accent: "#fff", tip: 0 };
  // wheels
  ctx.fillStyle = "#1f1f2e";
  ctx.fillRect(-params.w / 2 - 2, -params.h / 2 - 3, 5, params.h + 6);
  ctx.fillRect(params.w / 2 - 3, -params.h / 2 - 3, 5, params.h + 6);
  // body
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-params.w / 2, -params.h / 2);
  ctx.lineTo(params.w / 2 - params.tip, -params.h / 2);
  ctx.lineTo(params.w / 2, 0);
  ctx.lineTo(params.w / 2 - params.tip, params.h / 2);
  ctx.lineTo(-params.w / 2, params.h / 2);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "#1f1f2e"; ctx.lineWidth = 3; ctx.stroke();
  // window
  ctx.fillStyle = params.accent;
  ctx.fillRect(-2, -params.h / 2 + 3, 10, params.h - 6);
  ctx.restore();
}

// Tank shape renderer by skin id
export function drawTankSkin(ctx, x, y, a, color, skin = "basic") {
  ctx.save(); ctx.translate(x, y); ctx.rotate(a);
  const P = {
    basic:  { bw: 32, bh: 26, bl: 26, brW: 6 },
    heavy:  { bw: 38, bh: 30, bl: 30, brW: 8 },
    sniper: { bw: 30, bh: 22, bl: 36, brW: 4 },
    nuke:   { bw: 40, bh: 32, bl: 28, brW: 12 },
  }[skin] || { bw: 32, bh: 26, bl: 26, brW: 6 };
  // Treads
  ctx.fillStyle = "#1f1f2e";
  ctx.fillRect(-P.bw / 2 - 2, -P.bh / 2, 5, P.bh);
  ctx.fillRect(P.bw / 2 - 3, -P.bh / 2, 5, P.bh);
  // Hull
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.roundRect(-P.bw / 2, -P.bh / 2 + 3, P.bw, P.bh - 6, 5); ctx.fill();
  ctx.strokeStyle = "#1f1f2e"; ctx.lineWidth = 3; ctx.stroke();
  // Turret
  ctx.fillStyle = shade(color, -30);
  ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  // Barrel
  ctx.fillStyle = "#37474f";
  ctx.fillRect(0, -P.brW / 2, P.bl, P.brW);
  ctx.strokeRect(0, -P.brW / 2, P.bl, P.brW);
  ctx.restore();
}
