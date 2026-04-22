// Inlined stickman drawing helpers (kept separate for draw.js to import cleanly)
export function drawGlowStick(ctx, x, y, a, b, c) {
  let color, opts;
  if (typeof a === "string") { color = a; opts = b || {}; }
  else { color = b; opts = c || {}; }
  const { t = 0, walking = false, scale = 1, holding = null, hurt = false } = opts;
  ctx.save();
  ctx.translate(x, y);
  if (scale !== 1) ctx.scale(scale, 1);

  const g = ctx.createRadialGradient(0, 0, 6, 0, 0, 50);
  g.addColorStop(0, color + "bb");
  g.addColorStop(0.5, color + "44");
  g.addColorStop(1, color + "00");
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(0, 0, 50, 0, Math.PI * 2); ctx.fill();

  ctx.fillStyle = "rgba(0,0,0,.4)";
  ctx.beginPath(); ctx.ellipse(0, 28, 16, 5, 0, 0, Math.PI * 2); ctx.fill();

  const legSwing = walking ? Math.sin(t * 14) * 8 : 0;
  const armSwing = walking ? Math.cos(t * 14) * 7 : 0;
  const bodyFill = color;

  ctx.strokeStyle = bodyFill; ctx.lineWidth = 6; ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-5, 8); ctx.lineTo(-5 + legSwing, 26);
  ctx.moveTo(5, 8); ctx.lineTo(5 - legSwing, 26);
  ctx.stroke();

  ctx.fillStyle = bodyFill;
  ctx.beginPath(); ctx.roundRect(-10, -10, 20, 20, 7); ctx.fill();
  ctx.strokeStyle = "rgba(0,0,0,.35)"; ctx.lineWidth = 2; ctx.stroke();

  ctx.strokeStyle = bodyFill; ctx.lineWidth = 6; ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-10, -4); ctx.lineTo(-18 - armSwing, 6);
  ctx.moveTo(10, -4); ctx.lineTo(18 + armSwing, 6);
  ctx.stroke();

  if (holding === "sword") {
    ctx.strokeStyle = "#e0f7fa"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(18, 6); ctx.lineTo(34, -12); ctx.stroke();
  } else if (holding === "bow") {
    ctx.strokeStyle = "#fff"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(20, 0, 12, -Math.PI / 2, Math.PI / 2); ctx.stroke();
  } else if (holding === "bomb") {
    ctx.fillStyle = "#1f1f2e";
    ctx.beginPath(); ctx.arc(18, 8, 7, 0, Math.PI * 2); ctx.fill();
  }

  ctx.fillStyle = bodyFill;
  ctx.beginPath(); ctx.arc(0, -20, 12, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#ffffff55";
  ctx.beginPath(); ctx.arc(-3, -23, 4, 0, Math.PI * 2); ctx.fill();

  ctx.fillStyle = "#fff";
  ctx.beginPath();
  ctx.ellipse(-4, -21, 3.2, 2.2, -0.35, 0, Math.PI * 2);
  ctx.ellipse(4, -21, 3.2, 2.2, 0.35, 0, Math.PI * 2);
  ctx.fill();

  if (hurt) {
    ctx.strokeStyle = "#fff"; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(-4, -14); ctx.lineTo(4, -14); ctx.stroke();
  }
  ctx.restore();
}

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
