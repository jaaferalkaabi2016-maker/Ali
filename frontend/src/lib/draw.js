/**
 * Stickman character drawing helpers (2D canvas).
 * drawStickman(ctx, x, y, angle, color, state)
 *  state: { walking: bool, hurt: bool, scale: number }
 */
export function drawStickman(ctx, x, y, angle, color, opts = {}) {
  const { walking = false, hurt = false, scale = 1, t = 0, holding = null } = opts;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);

  // Shadow
  ctx.fillStyle = "rgba(0,0,0,.25)";
  ctx.beginPath();
  ctx.ellipse(0, 22, 14, 4, 0, 0, Math.PI * 2);
  ctx.fill();

  const body = hurt ? "#ffaaaa" : "#ffffff";
  const stroke = "#1f1f2e";
  ctx.lineWidth = 3;
  ctx.lineCap = "round";

  // Legs (wiggle when walking)
  const legSwing = walking ? Math.sin(t * 12) * 6 : 0;
  ctx.strokeStyle = stroke;
  ctx.beginPath();
  ctx.moveTo(-4, 6);
  ctx.lineTo(-4 + legSwing, 22);
  ctx.moveTo(4, 6);
  ctx.lineTo(4 - legSwing, 22);
  ctx.stroke();

  // Body (shirt)
  ctx.fillStyle = color;
  ctx.strokeStyle = stroke;
  ctx.beginPath();
  ctx.roundRect(-8, -8, 16, 16, 4);
  ctx.fill();
  ctx.stroke();

  // Arms
  const armSwing = walking ? Math.cos(t * 12) * 5 : 0;
  ctx.strokeStyle = stroke;
  ctx.beginPath();
  ctx.moveTo(-8, -4);
  ctx.lineTo(-14 - armSwing, 4);
  ctx.moveTo(8, -4);
  ctx.lineTo(14 + armSwing, 4);
  ctx.stroke();

  // Held item (e.g. sword/bow) drawn on right hand
  if (holding === "sword") {
    ctx.strokeStyle = "#cfd8dc";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(14, 4); ctx.lineTo(28, -8);
    ctx.stroke();
    ctx.strokeStyle = "#8d6e63";
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(12, 5); ctx.lineTo(16, 3); ctx.stroke();
  } else if (holding === "bow") {
    ctx.strokeStyle = "#8d6e63";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(16, 0, 10, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();
    ctx.strokeStyle = "#fff";
    ctx.beginPath();
    ctx.moveTo(16, -10); ctx.lineTo(16, 10); ctx.stroke();
  } else if (holding === "bomb") {
    ctx.fillStyle = "#1f1f2e";
    ctx.beginPath(); ctx.arc(14, 4, 6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#ff6e00";
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(18, 0); ctx.lineTo(22, -6); ctx.stroke();
  }

  // Head
  ctx.fillStyle = body;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, -16, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Face
  ctx.fillStyle = stroke;
  ctx.beginPath(); ctx.arc(-3, -17, 1.2, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(3, -17, 1.2, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  if (hurt) { ctx.moveTo(-3, -13); ctx.lineTo(3, -13); }
  else { ctx.arc(0, -14, 2, 0, Math.PI); }
  ctx.stroke();

  ctx.restore();
}

export function drawHeart(ctx, x, y, size, color = "#ff4b5c") {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 20, size / 20);
  ctx.fillStyle = color;
  ctx.strokeStyle = "#1f1f2e";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 6);
  ctx.bezierCurveTo(-10, -4, -10, -14, 0, -8);
  ctx.bezierCurveTo(10, -14, 10, -4, 0, 6);
  ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.restore();
}

// Polyfill roundRect for older browsers
if (typeof CanvasRenderingContext2D !== "undefined" && !CanvasRenderingContext2D.prototype.roundRect) {
  CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
    if (typeof r === "number") r = [r, r, r, r];
    this.beginPath();
    this.moveTo(x + r[0], y);
    this.arcTo(x + w, y, x + w, y + h, r[1]);
    this.arcTo(x + w, y + h, x, y + h, r[2]);
    this.arcTo(x, y + h, x, y, r[3]);
    this.arcTo(x, y, x + w, y, r[0]);
    this.closePath();
    return this;
  };
}
