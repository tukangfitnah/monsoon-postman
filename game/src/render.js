// render.js — projected-3D canvas scene: sky and weather palettes,
// layered terrain (snow ridge, mesa, jungle hills, rice patchwork, sea
// glitter), perspective runways with threshold stripes and PAPI lights,
// glowing ring gates, 900 seeded scenery objects, traffic and birds,
// a detailed chase-view mail plane and a lit six-gauge cockpit.

import { AIRFIELDS, SCENERY, CLOUDS } from "./world.js";
import { clamp, angDiff } from "./flight.js";

const D2R = Math.PI / 180;

function project(p, wx, wy, wAlt, W, H) {
  // Camera looks along the nose; forward/right decompose the offset.
  const dx = wx - p.x, dy = wy - p.y;
  const head = p.heading * D2R;
  const fwd = dx * Math.sin(head) - dy * Math.cos(head);
  const right = dx * Math.cos(head) + dy * Math.sin(head);
  if (fwd < 30) return null;
  const focal = W * 0.62;
  const horizon = H * 0.46 + p.pitch * H * 0.011;
  return {
    x: W / 2 + (right / fwd) * focal,
    y: horizon + ((p.alt - wAlt) / fwd) * focal * 0.92,
    scale: focal / fwd,
    dist: Math.hypot(dx, dy),
    fwd,
  };
}

export function drawScene(ctx, W, H, s) {
  const { plane: p, weather: w, t } = s;
  const horizon = H * 0.46 + p.pitch * H * 0.011;
  const shakeX = p.shake * Math.sin(t * 31) * 3, shakeY = p.shake * Math.cos(t * 37) * 2.4;
  ctx.save();
  ctx.translate(shakeX, shakeY);
  // Roll the whole world against the bank, as a real horizon does.
  ctx.translate(W / 2, horizon);
  ctx.rotate(-p.bank * D2R * 0.82);
  ctx.translate(-W / 2, -horizon);

  drawSky(ctx, W, H, s, horizon);
  drawFarTerrain(ctx, W, H, s, horizon);
  drawGround(ctx, W, H, s, horizon);
  drawSeaGlitter(ctx, W, H, s, horizon);
  for (const f of AIRFIELDS) drawRunway(ctx, W, H, s, f);
  drawScenery(ctx, W, H, s);
  drawGates(ctx, W, H, s);
  drawTraffic(ctx, W, H, s);
  drawBirds(ctx, W, H, s);
  drawClouds(ctx, W, H, s, horizon);
  ctx.restore();

  drawPrecip(ctx, W, H, s);
  if (s.camera === "cockpit") drawCockpit(ctx, W, H, s);
  else drawPlane(ctx, W, H, s);
  // Soft vignette so the HUD text always wins against the sky.
  const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.95);
  vg.addColorStop(0, "rgba(0,0,0,0)");
  vg.addColorStop(1, "rgba(4,10,18,0.34)");
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, W, H);
}

function drawSky(ctx, W, H, s, horizon) {
  const { weather: w, plane: p, t } = s;
  const g = ctx.createLinearGradient(0, -H * 0.3, 0, horizon + 4);
  g.addColorStop(0, w.sky[0]); g.addColorStop(0.62, w.sky[1]); g.addColorStop(1, w.sky[2]);
  ctx.fillStyle = g;
  ctx.fillRect(-W * 0.4, -H * 0.5, W * 1.8, horizon + H * 0.5 + 4);
  if (w.id === "night" || w.id === "dusk") {
    ctx.fillStyle = "rgba(255,255,240,0.9)";
    for (let i = 0; i < 130; i++) {
      const sx = ((i * 197.3 - p.heading * 6) % (W * 1.6) + W * 1.6) % (W * 1.6) - W * 0.3;
      const sy = (i * 89.7) % (horizon * 0.85);
      const tw = 0.5 + 0.5 * Math.sin(t * 2 + i);
      ctx.globalAlpha = (w.id === "night" ? 0.95 : 0.45) * tw;
      ctx.fillRect(sx, sy, 2, 2);
    }
    ctx.globalAlpha = 1;
    // Moon with a bite taken out.
    const mx = W * 0.78 - angDiff(p.heading, 140) * 3, my = H * 0.14;
    ctx.fillStyle = "#f4ecd2";
    ctx.beginPath(); ctx.arc(mx, my, 26, 0, 7); ctx.fill();
    ctx.fillStyle = w.sky[0];
    ctx.beginPath(); ctx.arc(mx + 13, my - 7, 22, 0, 7); ctx.fill();
  } else if (w.sun >= 0) {
    const sunBearing = 95 + w.sun * 160;
    const sx = W / 2 + angDiff(sunBearing, p.heading) * W * 0.012;
    const sy = horizon - (0.12 + w.sun * 0.62) * H * 0.5;
    const glow = ctx.createRadialGradient(sx, sy, 4, sx, sy, H * 0.34);
    glow.addColorStop(0, "rgba(255,236,190,0.95)");
    glow.addColorStop(0.18, "rgba(255,205,130,0.45)");
    glow.addColorStop(1, "rgba(255,205,130,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(sx - H * 0.36, sy - H * 0.36, H * 0.72, H * 0.72);
    ctx.fillStyle = "#fff3d0";
    ctx.beginPath(); ctx.arc(sx, sy, 24, 0, 7); ctx.fill();
  }
}

function ridge(ctx, W, horizon, base, amp, scroll, seed, color, snow) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-W * 0.4, horizon + 6);
  for (let x = -W * 0.4; x <= W * 1.4; x += 26) {
    const u = (x + scroll) / 190;
    const hgt = base + amp * (0.55 + 0.45 * Math.sin(u * 1.7 + seed) * Math.sin(u * 0.43 + seed * 2.1));
    ctx.lineTo(x, horizon - hgt);
  }
  ctx.lineTo(W * 1.4, horizon + 6);
  ctx.closePath(); ctx.fill();
  if (snow) {
    ctx.fillStyle = "rgba(240,248,252,0.92)";
    for (let x = -W * 0.4; x <= W * 1.4; x += 26) {
      const u = (x + scroll) / 190;
      const hgt = base + amp * (0.55 + 0.45 * Math.sin(u * 1.7 + seed) * Math.sin(u * 0.43 + seed * 2.1));
      if (hgt > base + amp * 0.78) {
        ctx.beginPath();
        ctx.moveTo(x - 15, horizon - hgt + 17); ctx.lineTo(x, horizon - hgt);
        ctx.lineTo(x + 15, horizon - hgt + 17); ctx.lineTo(x + 5, horizon - hgt + 11);
        ctx.lineTo(x, horizon - hgt + 16); ctx.lineTo(x - 6, horizon - hgt + 10);
        ctx.closePath(); ctx.fill();
      }
    }
  }
}

function drawFarTerrain(ctx, W, H, s, horizon) {
  const { plane: p, weather: w } = s;
  const altFade = clamp(1 - (p.alt - 2500) / 7000, 0.45, 1);
  ctx.globalAlpha = altFade * w.vis;
  // Snow ridge far off, mesa band, jungle hills — three readable layers.
  ridge(ctx, W, horizon, H * 0.07, H * 0.115, p.heading * 4.2, 1.7, w.landFar, true);
  ridge(ctx, W, horizon, H * 0.03, H * 0.06, p.heading * 7.5, 4.3, shade(w.landFar, -14), false);
  ridge(ctx, W, horizon, H * 0.012, H * 0.05, p.heading * 12, 8.9, shade(w.land, 6), false);
  ctx.globalAlpha = 1;
  // The volcano: one cone with a crater and a smoke plume, bearing-true.
  const volc = AIRFIELDS.find((a) => a.id === "VOLC");
  const bearing = (Math.atan2(volc.x - p.x, -(volc.y - p.y)) / D2R + 360) % 360;
  const dist = Math.hypot(volc.x - p.x, volc.y - p.y);
  const vx = W / 2 + angDiff(bearing, p.heading) * W * 0.011;
  const vScale = clamp(3600 / Math.max(dist, 1200), 0.3, 1.15); // cone stays a landmark, not a wall
  if (vx > -260 && vx < W + 260) {
    const vh = H * 0.21 * vScale, vw = H * 0.34 * vScale;
    ctx.fillStyle = shade(w.land, -22);
    ctx.beginPath();
    ctx.moveTo(vx - vw, horizon + 4); ctx.lineTo(vx - vw * 0.14, horizon - vh);
    ctx.lineTo(vx + vw * 0.14, horizon - vh); ctx.lineTo(vx + vw, horizon + 4);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "rgba(255,120,60,0.85)";
    ctx.beginPath(); ctx.ellipse(vx, horizon - vh, vw * 0.13, 5 * vScale, 0, 0, 7); ctx.fill();
    ctx.fillStyle = "rgba(230,230,235,0.5)";
    for (let i = 0; i < 6; i++) {
      const pu = (s.t * 0.14 + i / 6) % 1;
      ctx.beginPath();
      ctx.ellipse(vx + pu * 70 * vScale, horizon - vh - pu * 90 * vScale,
        (10 + pu * 34) * vScale, (6 + pu * 15) * vScale, 0, 0, 7);
      ctx.fill();
    }
  }
}

function drawGround(ctx, W, H, s, horizon) {
  const { plane: p, weather: w } = s;
  const g = ctx.createLinearGradient(0, horizon, 0, H * 1.25);
  g.addColorStop(0, w.landFar); g.addColorStop(0.35, w.land); g.addColorStop(1, shade(w.land, -26));
  ctx.fillStyle = g;
  ctx.fillRect(-W * 0.4, horizon, W * 1.8, H * 1.3);
  // Rice-paddy patchwork rushing underneath: perspective rows whose
  // spacing breathes with altitude and speed, tinted like flooded fields.
  const rows = 15;
  const flow = (s.t * p.speed * 0.012) % 1;
  for (let i = 0; i < rows; i++) {
    const u = (i + flow) / rows;
    const y = horizon + Math.pow(u, 2.1) * H * 0.85;
    ctx.strokeStyle = i % 2 ? "rgba(255,255,220,0.13)" : "rgba(10,40,20,0.18)";
    ctx.lineWidth = 1 + u * 5;
    ctx.beginPath(); ctx.moveTo(-W * 0.4, y); ctx.lineTo(W * 1.4, y); ctx.stroke();
  }
  for (let i = -7; i <= 7; i++) {
    const spread = i * W * 0.055 + Math.sin(p.heading * D2R) * 0;
    ctx.strokeStyle = "rgba(10,40,20,0.14)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(W / 2 + spread * 0.22, horizon);
    ctx.lineTo(W / 2 + spread * 3.4 - p.bank * 2, H * 1.2);
    ctx.stroke();
  }
  // Coloured field patches between the rows: flooded blue, young green,
  // harvested gold, jungle dark — the patchwork a mail pilot navigates by.
  const patchCols = ["rgba(120,190,220,0.30)", "rgba(150,220,110,0.26)",
    "rgba(240,205,110,0.26)", "rgba(24,80,44,0.30)", "rgba(90,180,150,0.24)"];
  for (let i = 0; i < 42; i++) {
    const u = ((i * 0.381966 + s.t * p.speed * 0.0035) % 1);
    const y = horizon + Math.pow(u, 2.05) * H * 0.82;
    const x = ((i * 521.3 - p.x * 0.05 - p.heading * 3) % (W * 1.7) + W * 1.7) % (W * 1.7) - W * 0.35;
    const pw = 40 + u * 300, ph = 3 + u * 34;
    ctx.fillStyle = patchCols[i % patchCols.length];
    ctx.beginPath();
    ctx.moveTo(x, y); ctx.lineTo(x + pw, y - ph * 0.22);
    ctx.lineTo(x + pw * 1.12, y + ph); ctx.lineTo(x - pw * 0.1, y + ph * 1.1);
    ctx.closePath(); ctx.fill();
  }
  // Flooded paddy glints.
  ctx.fillStyle = "rgba(190,225,245,0.20)";
  for (let i = 0; i < 26; i++) {
    const u = ((i * 0.618 + s.t * p.speed * 0.004) % 1);
    const y = horizon + Math.pow(u, 2) * H * 0.8;
    const x = ((i * 337.7 - p.x * 0.02) % (W * 1.5) + W * 1.5) % (W * 1.5) - W * 0.25;
    ctx.fillRect(x, y, 26 + u * 130, 2 + u * 7);
  }
}

function drawSeaGlitter(ctx, W, H, s, horizon) {
  const { plane: p, weather: w } = s;
  // The western sea: visible when the nose points at the coast fields.
  const seaBearing = 262;
  const off = angDiff(seaBearing, p.heading);
  if (Math.abs(off) > 105) return;
  const cx = W / 2 + off * W * 0.011;
  const width = W * 0.85;
  const g = ctx.createLinearGradient(0, horizon, 0, H);
  g.addColorStop(0, shade(w.sea, 26)); g.addColorStop(1, w.sea);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(cx - width * 0.32, horizon + 2);
  ctx.lineTo(cx + width * 0.32, horizon + 2);
  ctx.lineTo(cx + width, H * 1.15);
  ctx.lineTo(cx - width, H * 1.15);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "rgba(255,240,200,0.5)";
  for (let i = 0; i < 44; i++) {
    const u = (i * 0.37 + s.t * 0.05) % 1;
    const y = horizon + 6 + Math.pow(u, 1.8) * H * 0.55;
    const x = cx + Math.sin(i * 12.9) * width * (0.1 + u * 0.5);
    ctx.globalAlpha = 0.16 + 0.5 * u * (w.dark > 0.5 ? 0.3 : 1);
    ctx.fillRect(x, y, 8 + u * 46, 2);
  }
  ctx.globalAlpha = 1;
}

function drawRunway(ctx, W, H, s, f) {
  const p = s.plane;
  const dist = Math.hypot(f.x - p.x, f.y - p.y);
  if (dist > 7500) return;
  const r = f.rwy * D2R;
  const ux = Math.sin(r), uy = -Math.cos(r);       // along runway
  const vx = Math.cos(r), vy = Math.sin(r);        // across runway
  const L = 620, Wd = 46;
  const corners = [
    [f.x - ux * L - vx * Wd, f.y - uy * L - vy * Wd],
    [f.x - ux * L + vx * Wd, f.y - uy * L + vy * Wd],
    [f.x + ux * L + vx * Wd, f.y + uy * L + vy * Wd],
    [f.x + ux * L - vx * Wd, f.y + uy * L - vy * Wd],
  ].map(([x, y]) => project(p, x, y, f.elev, W, H));
  if (corners.some((c) => !c)) return;
  const isDest = s.dest && f.id === s.dest.id;
  const isHome = s.home && f.id === s.home.id;
  ctx.fillStyle = isDest ? "#3d4652" : "#454d55";
  ctx.beginPath();
  corners.forEach((c, i) => i ? ctx.lineTo(c.x, c.y) : ctx.moveTo(c.x, c.y));
  ctx.closePath(); ctx.fill();
  // Edge lights, threshold stripes, centreline dashes, touchdown zone.
  const lerp = (a, b, u) => ({ x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u });
  ctx.fillStyle = "#ffd76a";
  for (let i = 0; i <= 10; i++) {
    const u = i / 10;
    for (const e of [lerp(corners[0], corners[3], u), lerp(corners[1], corners[2], u)]) {
      ctx.beginPath(); ctx.arc(e.x, e.y, clamp(2.6 * (e.scale || 1), 1.2, 4.5), 0, 7); ctx.fill();
    }
  }
  ctx.fillStyle = "rgba(255,255,255,0.92)";
  for (let i = 0; i < 6; i++) {
    const a = lerp(corners[0], corners[1], 0.08 + i * 0.15);
    const b = lerp(corners[3], corners[2], 0.08 + i * 0.15);
    const a2 = lerp(a, b, 0.045);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y); ctx.lineTo(lerp(corners[0], corners[1], 0.14 + i * 0.15).x, lerp(corners[0], corners[1], 0.14 + i * 0.15).y);
    ctx.lineTo(lerp(lerp(corners[0], corners[1], 0.14 + i * 0.15), b, 0.045).x, lerp(lerp(corners[0], corners[1], 0.14 + i * 0.15), b, 0.045).y);
    ctx.lineTo(a2.x, a2.y); ctx.closePath(); ctx.fill();
  }
  for (let i = 0; i < 9; i++) {
    const u0 = 0.06 + i * 0.105, u1 = u0 + 0.05;
    const a = lerp(lerp(corners[0], corners[1], 0.5), lerp(corners[3], corners[2], 0.5), u0);
    const b = lerp(lerp(corners[0], corners[1], 0.5), lerp(corners[3], corners[2], 0.5), u1);
    ctx.strokeStyle = "rgba(255,255,255,0.85)";
    ctx.lineWidth = clamp(3 * (a.scale || 1), 1, 6);
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  }
  // PAPI lights beside the threshold: red/white tells the glide path.
  const papiBase = project(p, f.x - ux * L * 0.82 + vx * (Wd + 55), f.y - uy * L * 0.82 + vy * (Wd + 55), f.elev, W, H);
  if (papiBase) {
    const glide = (p.alt - f.elev) / Math.max(dist, 1);
    const whites = glide > 0.085 ? 4 : glide > 0.062 ? 3 : glide > 0.045 ? 2 : glide > 0.03 ? 1 : 0;
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = i < whites ? "#ffffff" : "#ff3b30";
      ctx.beginPath();
      ctx.arc(papiBase.x + i * 11 * clamp(papiBase.scale, 0.4, 1.6), papiBase.y, clamp(4 * papiBase.scale, 1.6, 6), 0, 7);
      ctx.fill();
    }
  }
  // Approach strobes marching to the threshold at the destination.
  if (isDest) {
    for (let i = 1; i <= 6; i++) {
      const q = project(p, f.x - ux * (L + i * 130), f.y - uy * (L + i * 130), f.elev, W, H);
      if (!q) continue;
      const flash = (s.t * 2.2 - i * 0.16) % 1;
      ctx.fillStyle = flash < 0.14 ? "#ffffff" : "rgba(255,215,106,0.75)";
      ctx.beginPath(); ctx.arc(q.x, q.y, clamp(4.5 * q.scale, 1.4, 7), 0, 7); ctx.fill();
    }
  }
  // Name board + tower with a rotating beacon.
  const mid = project(p, f.x, f.y, f.elev, W, H);
  if (mid && dist < 5200) {
    ctx.font = `700 ${clamp(15 * mid.scale, 10, 26)}px system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(6,14,22,0.55)";
    const label = `${f.name} · RWY ${String(f.rwy / 10).padStart(2, "0")}`;
    const tw = ctx.measureText(label).width;
    ctx.fillRect(mid.x - tw / 2 - 8, mid.y - 34 * clamp(mid.scale, 0.5, 1.4), tw + 16, 24 * clamp(mid.scale, 0.5, 1.4));
    ctx.fillStyle = isDest ? "#ffd76a" : isHome ? "#9fe8ff" : "#e8f2f8";
    ctx.fillText(label, mid.x, mid.y - 16 * clamp(mid.scale, 0.5, 1.4));
  }
  if (f.tower) {
    const tq = project(p, f.x + vx * 190, f.y + vy * 190, f.elev, W, H);
    if (tq) {
      const th = clamp(120 * tq.scale, 8, 150);
      ctx.fillStyle = "#d8dee2";
      ctx.fillRect(tq.x - th * 0.09, tq.y - th, th * 0.18, th);
      ctx.fillStyle = "#22303c";
      ctx.fillRect(tq.x - th * 0.17, tq.y - th * 1.12, th * 0.34, th * 0.16);
      ctx.fillStyle = "rgba(140,220,255,0.85)";
      ctx.fillRect(tq.x - th * 0.15, tq.y - th * 1.1, th * 0.3, th * 0.09);
      const beam = Math.sin(s.t * 1.7) > 0;
      ctx.fillStyle = beam ? "#7dff9a" : "#ffffff";
      ctx.beginPath(); ctx.arc(tq.x, tq.y - th * 1.18, clamp(4 * tq.scale, 1.5, 6), 0, 7); ctx.fill();
    }
  }
}

function drawScenery(ctx, W, H, s) {
  const p = s.plane;
  let drawn = 0;
  for (const o of SCENERY) {
    const dx = o.x - p.x, dy = o.y - p.y;
    const d2 = dx * dx + dy * dy;
    if (d2 > 2600 * 2600 || d2 < 120 * 120) continue;
    const q = project(p, o.x, o.y, 0, W, H);
    if (!q || q.x < -80 || q.x > W + 80) continue;
    const sc = clamp(q.scale, 0.05, 2.2);
    const hgt = (26 + o.r * 30) * sc;
    if (o.k === 0) {          // palm
      ctx.strokeStyle = "#5a4630"; ctx.lineWidth = Math.max(1.4, 3 * sc);
      ctx.beginPath(); ctx.moveTo(q.x, q.y);
      ctx.quadraticCurveTo(q.x + 6 * sc, q.y - hgt * 0.7, q.x + 12 * sc, q.y - hgt); ctx.stroke();
      ctx.strokeStyle = "#2e7a3e"; ctx.lineWidth = Math.max(1.2, 2.4 * sc);
      for (let i = 0; i < 6; i++) {
        const a = i / 6 * Math.PI * 2;
        ctx.beginPath(); ctx.moveTo(q.x + 12 * sc, q.y - hgt);
        ctx.quadraticCurveTo(q.x + 12 * sc + Math.cos(a) * 22 * sc, q.y - hgt - 8 * sc,
          q.x + 12 * sc + Math.cos(a) * 34 * sc, q.y - hgt + 12 * sc); ctx.stroke();
      }
    } else if (o.k === 1) {   // house with a lit window
      ctx.fillStyle = ["#e8dcc4", "#d9c8a8", "#cfe0e4", "#e4cdb8"][Math.floor(o.r * 4)];
      ctx.fillRect(q.x - 20 * sc, q.y - 22 * sc, 40 * sc, 22 * sc);
      ctx.fillStyle = "#8a4a34";
      ctx.beginPath(); ctx.moveTo(q.x - 24 * sc, q.y - 22 * sc);
      ctx.lineTo(q.x, q.y - 38 * sc); ctx.lineTo(q.x + 24 * sc, q.y - 22 * sc);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = s.weather.dark > 0.3 ? "#ffd76a" : "#7aa4b8";
      ctx.fillRect(q.x - 12 * sc, q.y - 16 * sc, 8 * sc, 9 * sc);
      ctx.fillRect(q.x + 5 * sc, q.y - 16 * sc, 8 * sc, 9 * sc);
    } else if (o.k === 2) {   // wind turbine, blades turning
      ctx.strokeStyle = "#e6ecee"; ctx.lineWidth = Math.max(1.4, 3.4 * sc);
      ctx.beginPath(); ctx.moveTo(q.x, q.y); ctx.lineTo(q.x, q.y - hgt * 1.7); ctx.stroke();
      ctx.lineWidth = Math.max(1.2, 2.6 * sc);
      for (let i = 0; i < 3; i++) {
        const a = s.t * 1.9 + i * 2.094 + o.r * 6;
        ctx.beginPath(); ctx.moveTo(q.x, q.y - hgt * 1.7);
        ctx.lineTo(q.x + Math.cos(a) * 30 * sc, q.y - hgt * 1.7 + Math.sin(a) * 30 * sc); ctx.stroke();
      }
    } else if (o.k === 3) {   // pine / jungle tree
      ctx.fillStyle = "#4a3826";
      ctx.fillRect(q.x - 2 * sc, q.y - 12 * sc, 4 * sc, 12 * sc);
      ctx.fillStyle = shade(s.weather.land, -18);
      for (let i = 0; i < 3; i++) {
        const ww = (30 - i * 7) * sc, yy = q.y - (10 + i * 15) * sc;
        ctx.beginPath(); ctx.moveTo(q.x - ww / 2, yy); ctx.lineTo(q.x, yy - 24 * sc);
        ctx.lineTo(q.x + ww / 2, yy); ctx.closePath(); ctx.fill();
      }
    } else if (o.k === 4) {   // harbour crane / mast
      ctx.strokeStyle = "#c8542e"; ctx.lineWidth = Math.max(1.4, 3.6 * sc);
      ctx.beginPath(); ctx.moveTo(q.x, q.y); ctx.lineTo(q.x, q.y - hgt * 1.5);
      ctx.lineTo(q.x + 44 * sc, q.y - hgt * 1.5); ctx.stroke();
      ctx.lineWidth = Math.max(1, 1.6 * sc);
      ctx.beginPath(); ctx.moveTo(q.x + 38 * sc, q.y - hgt * 1.5);
      ctx.lineTo(q.x + 38 * sc, q.y - hgt * 0.8); ctx.stroke();
      ctx.fillStyle = "#2e6a8a";
      ctx.fillRect(q.x + 30 * sc, q.y - hgt * 0.8, 16 * sc, 10 * sc);
    } else {                  // lighthouse rock / beacon
      ctx.fillStyle = "#f2f2ee";
      ctx.beginPath(); ctx.moveTo(q.x - 9 * sc, q.y); ctx.lineTo(q.x - 5 * sc, q.y - hgt * 1.5);
      ctx.lineTo(q.x + 5 * sc, q.y - hgt * 1.5); ctx.lineTo(q.x + 9 * sc, q.y);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#d8402e";
      ctx.fillRect(q.x - 7.4 * sc, q.y - hgt * 1.05, 14.8 * sc, hgt * 0.24);
      ctx.fillRect(q.x - 8.6 * sc, q.y - hgt * 0.55, 17.2 * sc, hgt * 0.24);
      const sweep = Math.sin(s.t * 0.9 + o.r * 9);
      ctx.fillStyle = `rgba(255,236,170,${0.25 + 0.55 * Math.abs(sweep)})`;
      ctx.beginPath(); ctx.arc(q.x, q.y - hgt * 1.58, 6 * sc, 0, 7); ctx.fill();
      if (s.weather.dark > 0.35) {
        ctx.fillStyle = "rgba(255,236,170,0.13)";
        ctx.beginPath(); ctx.moveTo(q.x, q.y - hgt * 1.58);
        ctx.lineTo(q.x + sweep * 320 * sc, q.y - hgt * 1.58 - 26 * sc);
        ctx.lineTo(q.x + sweep * 320 * sc, q.y - hgt * 1.58 + 40 * sc);
        ctx.closePath(); ctx.fill();
      }
    }
    if (++drawn > 170) break;
  }
}

function drawGates(ctx, W, H, s) {
  const p = s.plane;
  s.gates.forEach((gate, i) => {
    if (gate.done && !gate.bullseye) return;
    const q = project(p, gate.x, gate.y, gate.alt, W, H);
    if (!q || q.dist > 9000) return;
    const isNext = i === s.nextGate;
    const rad = clamp(gate.r * q.scale, 7, H * 0.52);
    const pulse = 1 + Math.sin(s.t * 4) * 0.03;
    ctx.save();
    ctx.translate(q.x, q.y);
    ctx.scale(1, 0.94);
    ctx.lineWidth = clamp(rad * 0.075, 2.5, 17);
    ctx.strokeStyle = gate.done ? "rgba(125,255,154,0.85)" :
      isNext ? "#ffd76a" : "rgba(120,220,255,0.55)";
    ctx.shadowColor = isNext ? "rgba(255,190,60,0.9)" : "rgba(90,200,255,0.6)";
    ctx.shadowBlur = isNext ? 26 : 10;
    ctx.beginPath(); ctx.arc(0, 0, rad * pulse, 0, 7); ctx.stroke();
    ctx.shadowBlur = 0;
    // Segment ticks so the ring reads as built hardware, not a donut.
    ctx.lineWidth = clamp(rad * 0.045, 1.6, 9);
    ctx.strokeStyle = isNext ? "rgba(255,244,200,0.95)" : "rgba(220,245,255,0.6)";
    for (let k = 0; k < 12; k++) {
      const a = k / 12 * Math.PI * 2 + s.t * (isNext ? 0.5 : 0.12);
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * rad * 0.9, Math.sin(a) * rad * 0.9);
      ctx.lineTo(Math.cos(a) * rad * 1.08, Math.sin(a) * rad * 1.08);
      ctx.stroke();
    }
    if (isNext && rad > 26) {
      ctx.fillStyle = "#fff3d0";
      ctx.font = `800 ${clamp(rad * 0.34, 13, 44)}px system-ui, sans-serif`;
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(String(i + 1), 0, -rad * 0.62);
      ctx.font = `700 ${clamp(rad * 0.17, 10, 22)}px system-ui, sans-serif`;
      ctx.fillText("MAIL GATE", 0, rad * 0.66);
    }
    ctx.restore();
  });
}

function drawTraffic(ctx, W, H, s) {
  for (const ac of s.traffic) {
    const q = project(s.plane, ac.x, ac.y, ac.alt, W, H);
    if (!q || q.dist > 7000) continue;
    const sc = clamp(q.scale * 60, 3, 46);
    ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(Math.sin(s.t + ac.phase) * 0.14);
    ctx.fillStyle = ac.color;
    ctx.beginPath(); // simple distant aeroplane silhouette
    ctx.moveTo(-sc, 0); ctx.lineTo(-sc * 0.25, -sc * 0.16); ctx.lineTo(sc * 0.7, -sc * 0.1);
    ctx.lineTo(sc, 0); ctx.lineTo(sc * 0.7, sc * 0.14); ctx.lineTo(-sc * 0.25, sc * 0.18);
    ctx.closePath(); ctx.fill();
    ctx.fillRect(-sc * 0.12, -sc * 0.62, sc * 0.2, sc * 1.24);
    ctx.fillStyle = Math.sin(s.t * 6 + ac.phase) > 0.6 ? "#ffffff" : "rgba(255,255,255,0.25)";
    ctx.beginPath(); ctx.arc(0, -sc * 0.62, Math.max(1.4, sc * 0.07), 0, 7); ctx.fill();
    ctx.restore();
  }
}

function drawBirds(ctx, W, H, s) {
  ctx.strokeStyle = "rgba(20,30,40,0.75)";
  ctx.lineWidth = 2;
  for (let i = 0; i < 9; i++) {
    const bx = ((i * 173 + s.t * (26 + i * 3)) % (W + 240)) - 120;
    const by = H * 0.2 + Math.sin(s.t * 1.3 + i * 1.7) * 22 + (i % 3) * 26;
    const flap = Math.sin(s.t * 9 + i * 2.2) * 6;
    ctx.beginPath();
    ctx.moveTo(bx - 11, by + flap); ctx.quadraticCurveTo(bx - 4, by - 4, bx, by);
    ctx.quadraticCurveTo(bx + 4, by - 4, bx + 11, by + flap);
    ctx.stroke();
  }
}

function drawClouds(ctx, W, H, s, horizon) {
  const { plane: p, weather: w } = s;
  const count = Math.round(8 + w.cloud * 26);
  for (let i = 0; i < count; i++) {
    const c = CLOUDS[i % CLOUDS.length];
    const drift = (c.x + s.t * (6 + w.wind)) % 14000;
    const q = project(p, drift, c.y, 2600 + c.r * 1800, W, H);
    if (!q || q.dist > 11000) continue;
    const cw = clamp(340 * q.scale, 30, 560);
    const dark = w.dark;
    ctx.fillStyle = `rgba(${Math.round(248 - dark * 150)},${Math.round(250 - dark * 140)},${Math.round(252 - dark * 120)},${0.5 + w.cloud * 0.4})`;
    for (let k = 0; k < 5; k++) {
      ctx.beginPath();
      ctx.ellipse(q.x + (k - 2) * cw * 0.24, q.y + Math.sin(k * 2.1 + i) * cw * 0.05,
        cw * (0.3 - Math.abs(k - 2) * 0.05), cw * 0.13, 0, 0, 7);
      ctx.fill();
    }
    ctx.fillStyle = `rgba(90,110,130,${0.16 + dark * 0.3})`;
    ctx.beginPath(); ctx.ellipse(q.x, q.y + cw * 0.09, cw * 0.52, cw * 0.1, 0, 0, 7); ctx.fill();
  }
  void horizon;
}

function drawPrecip(ctx, W, H, s) {
  const w = s.weather;
  if (w.rain > 0) {
    ctx.strokeStyle = "rgba(190,220,240,0.55)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 0; i < 240; i++) {
      const x = (i * 67.3 + s.t * 620) % (W + 120) - 60;
      const y = (i * 113.7 + s.t * 1150) % (H + 60) - 30;
      ctx.moveTo(x, y); ctx.lineTo(x - 9, y + 30);
    }
    ctx.stroke();
  }
  if (w.snow > 0) {
    ctx.fillStyle = "rgba(255,255,255,0.9)";
    for (let i = 0; i < 220; i++) {
      const x = (i * 83.1 + Math.sin(s.t * 1.7 + i) * 26 + s.t * 90) % (W + 40) - 20;
      const y = (i * 97.3 + s.t * 150) % (H + 30) - 15;
      ctx.beginPath(); ctx.arc(x, y, 1.6 + (i % 3), 0, 7); ctx.fill();
    }
  }
}

// The hero: a cream-and-teal mail plane seen from behind-above, banking
// with the pilot, ailerons deflecting, prop a translucent disc, gear and
// flaps honest, mail sacks visible, nav lights and strobes lit.
export function drawPlane(ctx, W, H, s) {
  const p = s.plane;
  const cx = W / 2, cy = H * 0.66 + Math.sin(s.t * 2.1) * 3 - p.pitch * 1.6;
  const u = Math.min(W, H) / 780; // unit
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(p.bank * D2R * 0.9);
  ctx.scale(u, u);
  // Shadow on the ground far below is skipped; wing shadow on fuselage:
  // tailplane + fin
  ctx.fillStyle = "#0e7d86";
  ctx.beginPath(); ctx.moveTo(-118, 58); ctx.lineTo(-16, 40); ctx.lineTo(16, 40);
  ctx.lineTo(118, 58); ctx.lineTo(104, 74); ctx.lineTo(-104, 74); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#f6ead2";
  ctx.beginPath(); ctx.moveTo(-7, 44); ctx.lineTo(0, -34); ctx.lineTo(13, 40);
  ctx.lineTo(4, 52); ctx.lineTo(-9, 52); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#e8542e";
  ctx.beginPath(); ctx.moveTo(-2, -30); ctx.lineTo(1, -8); ctx.lineTo(11, 34); ctx.lineTo(3, 36);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#12303c";
  ctx.font = "800 17px system-ui, sans-serif"; ctx.textAlign = "center";
  ctx.fillText("MP-48", 3, 30);
  // main wing with dihedral, ailerons deflecting opposite
  const ail = p.aileron * 13;
  ctx.fillStyle = "#f6ead2";
  ctx.beginPath(); ctx.moveTo(-330, -6 - ail * 0.4); ctx.lineTo(-60, 6); ctx.lineTo(60, 6);
  ctx.lineTo(330, -6 + ail * 0.4); ctx.lineTo(322, 20 + ail * 0.4); ctx.lineTo(58, 30);
  ctx.lineTo(-58, 30); ctx.lineTo(-322, 20 - ail * 0.4); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#0e7d86";
  ctx.beginPath(); ctx.moveTo(-330, -6 - ail * 0.4); ctx.lineTo(-196, 0); ctx.lineTo(-196, 25);
  ctx.lineTo(-322, 20 - ail * 0.4); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(330, -6 + ail * 0.4); ctx.lineTo(196, 0); ctx.lineTo(196, 25);
  ctx.lineTo(322, 20 + ail * 0.4); ctx.closePath(); ctx.fill();
  // flap panels droop with the flap lever
  if (p.flaps > 0) {
    ctx.fillStyle = "#d9c9a4";
    const droop = p.flaps * 9;
    ctx.fillRect(-180, 24, 108, 8 + droop);
    ctx.fillRect(72, 24, 108, 8 + droop);
  }
  // fuselage
  const fg = ctx.createLinearGradient(-46, 0, 46, 0);
  fg.addColorStop(0, "#cdbb96"); fg.addColorStop(0.42, "#fdf6e0");
  fg.addColorStop(0.62, "#f6ead2"); fg.addColorStop(1, "#b7a37e");
  ctx.fillStyle = fg;
  ctx.beginPath();
  ctx.moveTo(0, -118);
  ctx.bezierCurveTo(40, -104, 48, -40, 44, 22);
  ctx.bezierCurveTo(40, 66, 20, 88, 0, 90);
  ctx.bezierCurveTo(-20, 88, -40, 66, -44, 22);
  ctx.bezierCurveTo(-48, -40, -40, -104, 0, -118);
  ctx.fill();
  // cheatline + mail door + sacks
  ctx.fillStyle = "#e8542e";
  ctx.fillRect(-45, -6, 90, 10);
  ctx.strokeStyle = "rgba(18,48,60,0.55)"; ctx.lineWidth = 2.4;
  ctx.strokeRect(-34, 12, 30, 44);
  ctx.fillStyle = "#12303c";
  ctx.font = "800 13px system-ui, sans-serif";
  ctx.fillText("MAIL", -19, 38);
  ctx.fillStyle = "#a9803e";
  ctx.beginPath(); ctx.ellipse(22, 34, 15, 19, 0.2, 0, 7); ctx.fill();
  ctx.strokeStyle = "#7a5a28"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(10, 20); ctx.lineTo(34, 20); ctx.stroke();
  // canopy glass with a pilot silhouette and lit panel glow
  const cg = ctx.createLinearGradient(-30, -96, 30, -40);
  cg.addColorStop(0, "#bfeaff"); cg.addColorStop(0.5, "#3a7ea8"); cg.addColorStop(1, "#16344a");
  ctx.fillStyle = cg;
  ctx.beginPath(); ctx.ellipse(0, -66, 30, 38, 0, 0, 7); ctx.fill();
  ctx.fillStyle = "rgba(10,24,34,0.85)";
  ctx.beginPath(); ctx.arc(0, -74, 11, 0, 7); ctx.fill();
  ctx.fillRect(-13, -64, 26, 20);
  ctx.fillStyle = "rgba(255,214,120,0.9)";
  ctx.fillRect(-20, -46, 40, 5);
  ctx.strokeStyle = "rgba(255,255,255,0.75)"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(-9, -78, 15, 24, -0.4, Math.PI * 0.9, Math.PI * 1.55); ctx.stroke();
  // engine cowling + spinning prop disc + spinner
  ctx.fillStyle = "#0e7d86";
  ctx.beginPath(); ctx.ellipse(0, -112, 34, 20, 0, 0, 7); ctx.fill();
  ctx.fillStyle = "rgba(30,40,48,0.30)";
  ctx.beginPath(); ctx.ellipse(0, -122, 118, 15, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = "rgba(240,248,252,0.5)"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(0, -122, 118, 15, 0, 0, 7); ctx.stroke();
  const blade = Math.sin(p.prop) * 112;
  ctx.strokeStyle = "rgba(24,32,40,0.85)"; ctx.lineWidth = 9; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(-blade, -122 - Math.cos(p.prop) * 8);
  ctx.lineTo(blade, -122 + Math.cos(p.prop) * 8); ctx.stroke();
  ctx.fillStyle = "#e8542e";
  ctx.beginPath(); ctx.arc(0, -122, 11, 0, 7); ctx.fill();
  // gear legs + wheels, or tucked away
  if (p.gear) {
    ctx.strokeStyle = "#3c4a52"; ctx.lineWidth = 7;
    for (const side of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(side * 34, 44); ctx.lineTo(side * 58, 96); ctx.stroke();
      ctx.fillStyle = "#1c242a";
      ctx.beginPath(); ctx.ellipse(side * 60, 104, 13, 17, 0, 0, 7); ctx.fill();
      ctx.fillStyle = "#cfd8dc";
      ctx.beginPath(); ctx.arc(side * 60, 104, 6, 0, 7); ctx.fill();
    }
    ctx.strokeStyle = "#3c4a52"; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(0, 82); ctx.lineTo(0, 112); ctx.stroke();
    ctx.fillStyle = "#1c242a";
    ctx.beginPath(); ctx.ellipse(0, 118, 9, 12, 0, 0, 7); ctx.fill();
  }
  // nav lights: red left, green right, white tail; strobes flash
  const strobe = (s.t * 1.4) % 1 < 0.07;
  light(ctx, -330, 2 - ail * 0.4, "#ff3b30", 8);
  light(ctx, 330, 2 + ail * 0.4, "#2eff7a", 8);
  light(ctx, 0, 90, "#ffffff", strobe ? 13 : 6);
  if (strobe) { light(ctx, -330, 2, "#ffffff", 15); light(ctx, 330, 2, "#ffffff", 15); }
  // wingtip vortices in humid air at high lift
  if (!p.onGround && Math.abs(p.bank) > 18) {
    ctx.strokeStyle = "rgba(255,255,255,0.4)"; ctx.lineWidth = 4;
    for (const side of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(side * 326, 8);
      ctx.quadraticCurveTo(side * 300, 60, side * 236, 118); ctx.stroke();
    }
  }
  ctx.restore();
}

function light(ctx, x, y, color, r) {
  const g = ctx.createRadialGradient(x, y, 1, x, y, r * 2.6);
  g.addColorStop(0, color); g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, r * 2.6, 0, 7); ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.beginPath(); ctx.arc(x, y, r * 0.42, 0, 7); ctx.fill();
}

// Cockpit: canopy frame, glareshield, six lit gauges (airspeed, attitude,
// altimeter, turn, heading, vertical speed), annunciators, moving yoke,
// throttle quadrant and the mail sack riding shotgun.
export function drawCockpit(ctx, W, H, s) {
  const p = s.plane;
  const panelY = H * 0.68;
  // canopy pillars
  ctx.fillStyle = "#1d2b33";
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(W * 0.075, 0); ctx.lineTo(W * 0.16, panelY);
  ctx.lineTo(0, H); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(W, 0); ctx.lineTo(W * 0.925, 0); ctx.lineTo(W * 0.84, panelY);
  ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
  ctx.fillRect(0, 0, W, H * 0.045);
  ctx.fillStyle = "rgba(160,220,255,0.10)";
  ctx.beginPath(); ctx.moveTo(W * 0.1, 0); ctx.lineTo(W * 0.3, 0); ctx.lineTo(W * 0.2, panelY);
  ctx.lineTo(W * 0.13, panelY); ctx.closePath(); ctx.fill();
  // nose cowl + prop arc
  ctx.fillStyle = "#0e7d86";
  ctx.beginPath(); ctx.ellipse(W / 2, panelY + 6, W * 0.13, H * 0.075, 0, Math.PI, 0); ctx.fill();
  ctx.strokeStyle = "rgba(240,248,252,0.35)"; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.ellipse(W / 2, panelY - H * 0.02, W * 0.21, H * 0.045, 0, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
  // panel
  const pg = ctx.createLinearGradient(0, panelY, 0, H);
  pg.addColorStop(0, "#2c3e48"); pg.addColorStop(0.12, "#1d2b33"); pg.addColorStop(1, "#101a20");
  ctx.fillStyle = pg;
  ctx.fillRect(0, panelY, W, H - panelY);
  ctx.fillStyle = "#0a1218";
  ctx.fillRect(0, panelY, W, 10);
  const gy = panelY + (H - panelY) * 0.42;
  const gr = Math.min(W, H) * 0.062;
  const gauges = [
    { x: 0.30, label: "AIRSPEED KT", draw: () => dial(ctx, p.speed / 180, "#7dff9a") },
    { x: 0.40, label: "ATTITUDE", draw: () => attitude(ctx, gr, p) },
    { x: 0.50, label: "ALTIMETER FT", draw: () => dial(ctx, (p.alt % 1000) / 1000, "#ffd76a", String(Math.round(p.alt))) },
    { x: 0.60, label: "HEADING", draw: () => dial(ctx, p.heading / 360, "#9fe8ff", String(Math.round(p.heading)).padStart(3, "0") + "°") },
    { x: 0.70, label: "VERT SPEED", draw: () => dial(ctx, 0.5 + clamp(p.vspeed / 4000, -0.5, 0.5), "#ffb08a") },
    { x: 0.80, label: "FUEL %", draw: () => dial(ctx, p.fuel / 100, p.fuel < 20 ? "#ff5a4a" : "#c4e88a", String(Math.round(p.fuel))) },
  ];
  for (const gdef of gauges) {
    const gx = W * gdef.x;
    ctx.save(); ctx.translate(gx, gy);
    ctx.fillStyle = "#0a141b";
    ctx.beginPath(); ctx.arc(0, 0, gr, 0, 7); ctx.fill();
    ctx.strokeStyle = "#54666f"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, gr, 0, 7); ctx.stroke();
    ctx.save();
    ctx.beginPath(); ctx.arc(0, 0, gr - 3, 0, 7); ctx.clip();
    gdef.draw();
    ctx.restore();
    ctx.fillStyle = "#cfe2ea";
    ctx.font = `700 ${Math.max(10, gr * 0.24)}px system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.fillText(gdef.label, 0, gr + 20);
    ctx.restore();
  }
  // annunciators: gear, flaps, stall, brake
  const ann = [
    ["GEAR " + (p.gear ? "DOWN" : "UP"), p.gear ? "#2eff7a" : "#54666f"],
    ["FLAPS " + p.flaps * 15 + "°", p.flaps ? "#ffd76a" : "#54666f"],
    ["STALL", p.stalled ? (Math.sin(s.t * 14) > 0 ? "#ff3b30" : "#7a1610") : "#3a2a28"],
    ["BRAKE", p.brake ? "#ffb08a" : "#54666f"],
  ];
  ann.forEach(([txt, col], i) => {
    const ax = W * 0.30 + i * W * 0.115, ay = panelY + 22;
    ctx.fillStyle = "#0a141b"; ctx.fillRect(ax - 52, ay - 13, 104, 26);
    ctx.strokeStyle = col; ctx.lineWidth = 1.6; ctx.strokeRect(ax - 52, ay - 13, 104, 26);
    ctx.fillStyle = col;
    ctx.font = "800 13px system-ui, sans-serif"; ctx.textAlign = "center";
    ctx.fillText(txt, ax, ay + 4.5);
  });
  // yoke, turning and pushing with the pilot
  ctx.save();
  ctx.translate(W * 0.40, H * 0.94 + p.elevator * 12);
  ctx.rotate(p.aileron * 0.55);
  ctx.strokeStyle = "#0a1218"; ctx.lineWidth = 15; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(0, 60); ctx.lineTo(0, 0); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-72, -16); ctx.quadraticCurveTo(0, 12, 72, -16); ctx.stroke();
  ctx.fillStyle = "#e8542e";
  ctx.beginPath(); ctx.arc(0, 2, 13, 0, 7); ctx.fill();
  ctx.restore();
  // throttle quadrant
  const qx = W * 0.62, qy = H * 0.90;
  ctx.fillStyle = "#0a141b"; ctx.fillRect(qx - 16, qy - 74, 32, 96);
  ctx.strokeStyle = "#54666f"; ctx.lineWidth = 2; ctx.strokeRect(qx - 16, qy - 74, 32, 96);
  ctx.strokeStyle = "#cfe2ea"; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(qx, qy + 14); ctx.lineTo(qx, qy - 58 * p.throttle); ctx.stroke();
  ctx.fillStyle = "#e8542e";
  ctx.beginPath(); ctx.arc(qx, qy - 58 * p.throttle, 11, 0, 7); ctx.fill();
  ctx.fillStyle = "#cfe2ea"; ctx.font = "700 11px system-ui, sans-serif"; ctx.textAlign = "center";
  ctx.fillText("THROTTLE", qx, qy + 36);
  // mail sack on the right seat
  ctx.fillStyle = "#a9803e";
  ctx.beginPath(); ctx.ellipse(W * 0.90, H * 0.90, 44, 54, 0.12, 0, 7); ctx.fill();
  ctx.strokeStyle = "#7a5a28"; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(W * 0.90 - 34, H * 0.90 - 34); ctx.lineTo(W * 0.90 + 36, H * 0.90 - 40); ctx.stroke();
  ctx.fillStyle = "#3a2a12"; ctx.font = "800 15px system-ui, sans-serif";
  ctx.fillText("MAIL", W * 0.90, H * 0.90 + 6);
  // compass card on the glareshield
  ctx.fillStyle = "#0a141b";
  ctx.beginPath(); ctx.arc(W / 2, panelY - 16, 30, 0, 7); ctx.fill();
  ctx.strokeStyle = "#54666f"; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(W / 2, panelY - 16, 30, 0, 7); ctx.stroke();
  ctx.fillStyle = "#ffd76a"; ctx.font = "800 15px system-ui, sans-serif";
  ctx.fillText(String(Math.round(p.heading)).padStart(3, "0") + "°", W / 2, panelY - 11);
}

function dial(ctx, frac, color, centreText) {
  const r = Math.min(90, 90);
  void r;
  ctx.strokeStyle = "rgba(200,225,238,0.5)"; ctx.lineWidth = 2;
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * 0.75 + i / 10 * Math.PI * 1.5;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 34, Math.sin(a) * 34);
    ctx.lineTo(Math.cos(a) * 42, Math.sin(a) * 42);
    ctx.stroke();
  }
  const a = Math.PI * 0.75 + clamp(frac, 0, 1) * Math.PI * 1.5;
  ctx.strokeStyle = color; ctx.lineWidth = 4; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * 38, Math.sin(a) * 38); ctx.stroke();
  ctx.fillStyle = "#e8f2f8";
  ctx.beginPath(); ctx.arc(0, 0, 5, 0, 7); ctx.fill();
  if (centreText) {
    ctx.fillStyle = color;
    ctx.font = "800 17px system-ui, sans-serif"; ctx.textAlign = "center";
    ctx.fillText(centreText, 0, 26);
  }
}

function attitude(ctx, gr, p) {
  ctx.save();
  ctx.rotate(-p.bank * D2R);
  ctx.translate(0, p.pitch * 1.5);
  ctx.fillStyle = "#3a7ec8"; ctx.fillRect(-gr, -gr * 1.6, gr * 2, gr * 1.6);
  ctx.fillStyle = "#8a5f34"; ctx.fillRect(-gr, 0, gr * 2, gr * 1.6);
  ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(-gr, 0); ctx.lineTo(gr, 0); ctx.stroke();
  ctx.lineWidth = 1.6;
  for (const off of [-22, -11, 11, 22]) {
    ctx.beginPath(); ctx.moveTo(-18, off); ctx.lineTo(18, off); ctx.stroke();
  }
  ctx.restore();
  ctx.strokeStyle = "#ffd76a"; ctx.lineWidth = 4; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(-30, 0); ctx.lineTo(-9, 0); ctx.lineTo(0, 7); ctx.lineTo(9, 0); ctx.lineTo(30, 0); ctx.stroke();
}

export function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = clamp((n >> 16) + amt, 0, 255);
  const g = clamp(((n >> 8) & 255) + amt, 0, 255);
  const b = clamp((n & 255) + amt, 0, 255);
  return `rgb(${r},${g},${b})`;
}
