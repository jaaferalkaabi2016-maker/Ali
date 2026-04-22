// Scenery helpers for richer visuals
export function drawTree(ctx, x, y, scale = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale);
  // trunk
  ctx.fillStyle = "#5d4037";
  ctx.fillRect(-4, 0, 8, 18);
  ctx.strokeStyle = "#3e2723"; ctx.lineWidth = 2;
  ctx.strokeRect(-4, 0, 8, 18);
  // leaves 3 rounded clumps
  ctx.fillStyle = "#2e7d32";
  ctx.beginPath(); ctx.arc(0, -8, 14, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#388e3c";
  ctx.beginPath(); ctx.arc(-8, -14, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#43a047";
  ctx.beginPath(); ctx.arc(8, -12, 10, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#1b5e20"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(0, -10, 16, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
}

export function drawCactus(ctx, x, y, scale = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale);
  ctx.fillStyle = "#2e7d32"; ctx.strokeStyle = "#1b5e20"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(-5, -22, 10, 30, 4); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.roundRect(-14, -14, 10, 14, 4); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.roundRect(4, -18, 10, 14, 4); ctx.fill(); ctx.stroke();
  // spines
  ctx.strokeStyle = "#fff9c4"; ctx.lineWidth = 1;
  for (let i = -18; i < 6; i += 4) {
    ctx.beginPath(); ctx.moveTo(-3, i); ctx.lineTo(-6, i - 1); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(3, i); ctx.lineTo(6, i - 1); ctx.stroke();
  }
  ctx.restore();
}

export function drawBush(ctx, x, y, scale = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale);
  ctx.fillStyle = "#558b2f";
  ctx.beginPath(); ctx.arc(-6, 0, 8, 0, Math.PI * 2);
  ctx.arc(6, 0, 8, 0, Math.PI * 2);
  ctx.arc(0, -4, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#33691e"; ctx.lineWidth = 2; ctx.stroke();
  ctx.restore();
}

export function drawHouse(ctx, x, y, scale = 1, color = "#e57373") {
  ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale);
  // base
  ctx.fillStyle = color; ctx.strokeStyle = "#1f1f2e"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(-20, -10, 40, 30, 2); ctx.fill(); ctx.stroke();
  // roof
  ctx.fillStyle = "#3e2723";
  ctx.beginPath();
  ctx.moveTo(-24, -10); ctx.lineTo(0, -28); ctx.lineTo(24, -10); ctx.closePath();
  ctx.fill(); ctx.stroke();
  // door
  ctx.fillStyle = "#5d4037";
  ctx.fillRect(-5, 4, 10, 16); ctx.strokeRect(-5, 4, 10, 16);
  // window
  ctx.fillStyle = "#81d4fa";
  ctx.fillRect(-16, -4, 8, 8); ctx.strokeRect(-16, -4, 8, 8);
  ctx.fillRect(8, -4, 8, 8); ctx.strokeRect(8, -4, 8, 8);
  ctx.restore();
}

export function drawFlag(ctx, x, y, color = "#ff4b5c") {
  ctx.strokeStyle = "#5d4037"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 28); ctx.stroke();
  ctx.fillStyle = color; ctx.strokeStyle = "#1f1f2e"; ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, y - 28); ctx.lineTo(x + 16, y - 24); ctx.lineTo(x, y - 20); ctx.closePath();
  ctx.fill(); ctx.stroke();
}

export function drawRock(ctx, x, y, scale = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale);
  ctx.fillStyle = "#9e9e9e";
  ctx.beginPath();
  ctx.moveTo(-10, 2); ctx.lineTo(-6, -6); ctx.lineTo(2, -8);
  ctx.lineTo(10, -2); ctx.lineTo(8, 5); ctx.lineTo(-4, 6); ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#616161"; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = "#bdbdbd";
  ctx.beginPath(); ctx.arc(-2, -3, 3, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function drawBarrel(ctx, x, y) {
  ctx.fillStyle = "#c62828";
  ctx.beginPath(); ctx.ellipse(x, y, 10, 12, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#1f1f2e"; ctx.lineWidth = 2; ctx.stroke();
  ctx.strokeStyle = "#1f1f2e"; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(x - 8, y - 4); ctx.lineTo(x + 8, y - 4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x - 8, y + 4); ctx.lineTo(x + 8, y + 4); ctx.stroke();
}

export function drawFog(ctx, W, H, t) {
  ctx.save();
  for (let i = 0; i < 5; i++) {
    const offX = (t * (8 + i * 3)) % (W + 200) - 100;
    const y = 80 + i * (H / 6);
    const grd = ctx.createRadialGradient(offX, y, 10, offX, y, 160);
    grd.addColorStop(0, "rgba(255,255,255,.25)");
    grd.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = grd;
    ctx.fillRect(offX - 160, y - 80, 320, 160);
  }
  ctx.restore();
}

export function drawRoadTile(ctx, x, y, w, h) {
  ctx.fillStyle = "#424242";
  ctx.fillRect(x, y, w, h);
  // dashed yellow line
  ctx.fillStyle = "#fdd835";
  for (let k = x + 10; k < x + w - 10; k += 32) {
    ctx.fillRect(k, y + h / 2 - 3, 18, 6);
  }
  // edges
  ctx.fillStyle = "#fff";
  ctx.fillRect(x, y, w, 3);
  ctx.fillRect(x, y + h - 3, w, 3);
}

// Draw stars/clouds/birds decorations
export function drawBird(ctx, x, y, t) {
  ctx.strokeStyle = "#1f1f2e"; ctx.lineWidth = 2;
  const flap = Math.sin(t * 6) * 4;
  ctx.beginPath();
  ctx.moveTo(x - 8, y); ctx.quadraticCurveTo(x - 4, y - 4 - flap, x, y);
  ctx.quadraticCurveTo(x + 4, y - 4 - flap, x + 8, y);
  ctx.stroke();
}

export function drawCloud(ctx, x, y, scale = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale);
  ctx.fillStyle = "rgba(255,255,255,.95)";
  ctx.beginPath();
  ctx.arc(-14, 0, 12, 0, Math.PI * 2);
  ctx.arc(0, -6, 14, 0, Math.PI * 2);
  ctx.arc(14, 0, 12, 0, Math.PI * 2);
  ctx.arc(0, 4, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawGrassBlade(ctx, x, y) {
  ctx.strokeStyle = "#558b2f"; ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + 2, y - 5, x + 1, y - 10);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x + 3, y);
  ctx.quadraticCurveTo(x + 5, y - 4, x + 6, y - 8);
  ctx.stroke();
}

// Deterministic pseudo-random scenery placement. Returns list of items.
export function makeScenery(W, H, seed, theme = "desert") {
  const rng = mulberry(seed);
  const items = [];
  const count = 18;
  for (let i = 0; i < count; i++) {
    const x = 30 + rng() * (W - 60);
    const y = 30 + rng() * (H - 60);
    const kind = rng();
    if (theme === "desert") {
      if (kind < 0.5) items.push({ type: "cactus", x, y, s: 0.7 + rng() * 0.6 });
      else if (kind < 0.8) items.push({ type: "rock", x, y, s: 0.6 + rng() * 0.7 });
      else items.push({ type: "barrel", x, y });
    } else if (theme === "forest") {
      if (kind < 0.5) items.push({ type: "tree", x, y, s: 0.6 + rng() * 0.6 });
      else if (kind < 0.8) items.push({ type: "bush", x, y, s: 0.7 + rng() * 0.6 });
      else items.push({ type: "rock", x, y, s: 0.6 + rng() * 0.5 });
    } else if (theme === "city") {
      if (kind < 0.5) items.push({ type: "house", x, y, s: 0.7 + rng() * 0.5, color: ["#e57373", "#64b5f6", "#81c784", "#ffb74d"][Math.floor(rng() * 4)] });
      else if (kind < 0.8) items.push({ type: "tree", x, y, s: 0.5 + rng() * 0.4 });
      else items.push({ type: "flag", x, y, color: ["#ff4b5c", "#4aa8ff"][Math.floor(rng() * 2)] });
    }
  }
  return items;
}

function mulberry(seed) {
  let a = seed;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function renderScenery(ctx, items, t = 0) {
  for (const it of items) {
    if (it.type === "tree")   drawTree(ctx, it.x, it.y, it.s);
    else if (it.type === "cactus") drawCactus(ctx, it.x, it.y, it.s);
    else if (it.type === "bush")   drawBush(ctx, it.x, it.y, it.s);
    else if (it.type === "rock")   drawRock(ctx, it.x, it.y, it.s);
    else if (it.type === "barrel") drawBarrel(ctx, it.x, it.y);
    else if (it.type === "house")  drawHouse(ctx, it.x, it.y, it.s, it.color);
    else if (it.type === "flag")   drawFlag(ctx, it.x, it.y, it.color);
  }
}
