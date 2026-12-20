// hud.js — flight-path marker, pitch ladder, speed and altitude tapes,
// compass ribbon, gate guidance arrow, contract card, chart minimap with
// all 12 airfields, stamp book, menus, help and the debrief card.

import { AIRFIELDS, CONTRACTS, WEATHERS, STAMP_PAIRS } from "./world.js";
import { clamp, angDiff } from "./flight.js";

const INK = "#eaf6ff", GOLD = "#ffd76a", CYAN = "#9fe8ff", GREEN = "#7dff9a", RED = "#ff6a5a";

function panel(ctx, x, y, w, h, alpha = 0.52) {
  ctx.fillStyle = `rgba(6,16,26,${alpha})`;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = "rgba(159,232,255,0.35)"; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 12); ctx.stroke();
}

export function drawHud(ctx, W, H, s) {
  const p = s.plane;
  drawCompass(ctx, W, s);
  drawTapes(ctx, W, H, s);
  drawFlightPath(ctx, W, H, s);
  drawContractCard(ctx, W, H, s);
  drawMinimap(ctx, W, H, s);
  drawWarnings(ctx, W, H, s);
  if (s.message && s.t < s.messageUntil) {
    ctx.font = "800 30px system-ui, sans-serif"; ctx.textAlign = "center";
    ctx.fillStyle = "rgba(6,16,26,0.55)";
    const tw = ctx.measureText(s.message).width;
    ctx.beginPath(); ctx.roundRect(W / 2 - tw / 2 - 22, H * 0.2 - 30, tw + 44, 52, 14); ctx.fill();
    ctx.fillStyle = GOLD;
    ctx.fillText(s.message, W / 2, H * 0.2 + 8);
  }
  void p;
}

function drawCompass(ctx, W, s) {
  const p = s.plane;
  const cw = Math.min(560, W * 0.44), cx = W / 2 - cw / 2, cy = 16;
  panel(ctx, cx, cy, cw, 46, 0.5);
  ctx.save();
  ctx.beginPath(); ctx.roundRect(cx + 4, cy + 4, cw - 8, 38, 9); ctx.clip();
  ctx.textAlign = "center";
  for (let d = -70; d <= 70; d += 5) {
    const hdg = Math.round((p.heading + d) / 5) * 5;
    const x = W / 2 + angDiff(hdg, p.heading) * (cw / 130);
    const norm = ((hdg % 360) + 360) % 360;
    ctx.strokeStyle = "rgba(234,246,255,0.7)"; ctx.lineWidth = norm % 30 === 0 ? 2.4 : 1.2;
    ctx.beginPath(); ctx.moveTo(x, cy + 30); ctx.lineTo(x, cy + (norm % 30 === 0 ? 18 : 24)); ctx.stroke();
    if (norm % 30 === 0) {
      ctx.fillStyle = norm % 90 === 0 ? GOLD : INK;
      ctx.font = norm % 90 === 0 ? "800 17px system-ui, sans-serif" : "700 13px system-ui, sans-serif";
      const label = norm === 0 ? "N" : norm === 90 ? "E" : norm === 180 ? "S" : norm === 270 ? "W" : String(norm / 10).padStart(2, "0");
      ctx.fillText(label, x, cy + 16);
    }
  }
  // Gate / destination bearing bug on the ribbon.
  if (s.targetBearing !== null) {
    const off = clamp(angDiff(s.targetBearing, p.heading), -64, 64);
    const x = W / 2 + off * (cw / 130);
    ctx.fillStyle = GOLD;
    ctx.beginPath(); ctx.moveTo(x, cy + 44); ctx.lineTo(x - 8, cy + 32); ctx.lineTo(x + 8, cy + 32);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  ctx.fillStyle = GOLD;
  ctx.beginPath(); ctx.moveTo(W / 2, cy + 50); ctx.lineTo(W / 2 - 9, cy + 62); ctx.lineTo(W / 2 + 9, cy + 62);
  ctx.closePath(); ctx.fill();
  ctx.font = "800 19px system-ui, sans-serif"; ctx.textAlign = "center";
  ctx.fillStyle = INK;
  ctx.fillText("HDG " + String(Math.round(p.heading)).padStart(3, "0") + "°", W / 2, cy + 84);
}

function tape(ctx, x, y, h, value, step, fmt, label, color, bug) {
  panel(ctx, x, y, 86, h, 0.5);
  ctx.save();
  ctx.beginPath(); ctx.roundRect(x + 3, y + 3, 80, h - 6, 9); ctx.clip();
  const midY = y + h / 2;
  const pxPer = h / (step * 7);
  const first = Math.floor((value - step * 4) / step) * step;
  ctx.textAlign = "center";
  for (let v = first; v < value + step * 4.5; v += step) {
    const yy = midY - (v - value) * pxPer;
    ctx.strokeStyle = "rgba(234,246,255,0.65)"; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(x + 8, yy); ctx.lineTo(x + 26, yy); ctx.stroke();
    ctx.fillStyle = INK; ctx.font = "700 14px system-ui, sans-serif";
    ctx.fillText(fmt(v), x + 52, yy + 5);
  }
  if (bug !== null && bug !== undefined) {
    const by = clamp(midY - (bug - value) * pxPer, y + 12, y + h - 12);
    ctx.fillStyle = GOLD;
    ctx.beginPath(); ctx.moveTo(x + 80, by); ctx.lineTo(x + 66, by - 8); ctx.lineTo(x + 66, by + 8);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  ctx.fillStyle = "rgba(6,16,26,0.88)";
  ctx.beginPath(); ctx.roundRect(x + 6, y + h / 2 - 19, 74, 38, 8); ctx.fill();
  ctx.strokeStyle = color; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x + 6, y + h / 2 - 19, 74, 38, 8); ctx.stroke();
  ctx.fillStyle = color; ctx.font = "800 21px system-ui, sans-serif"; ctx.textAlign = "center";
  ctx.fillText(fmt(Math.round(value)), x + 43, y + h / 2 + 7);
  ctx.fillStyle = CYAN; ctx.font = "700 11px system-ui, sans-serif";
  ctx.fillText(label, x + 43, y - 8);
}

function drawTapes(ctx, W, H, s) {
  const p = s.plane;
  const th = Math.min(330, H * 0.40), ty = H * 0.24; // tapes clear the chart
  tape(ctx, 22, ty, th, p.speed, 10, (v) => String(Math.max(0, v)), "SPEED KT", p.stalled ? RED : GREEN, 68);
  const gateAlt = s.nextGate < s.gates.length ? s.gates[s.nextGate].alt : (s.dest ? s.dest.elev : null);
  tape(ctx, W - 108, H * 0.355, Math.min(300, H * 0.36), p.alt, 200, (v) => String(Math.max(0, v)), "ALTITUDE FT", GOLD, gateAlt);
  // Vertical speed + throttle + fuel stack under the speed tape.
  const bx = 22, by = ty + th + 18;
  panel(ctx, bx, by, 86, 118, 0.5);
  ctx.textAlign = "center";
  ctx.fillStyle = CYAN; ctx.font = "700 11px system-ui, sans-serif";
  ctx.fillText("VERT FT/MIN", bx + 43, by + 18);
  ctx.fillStyle = p.vspeed < -700 ? RED : INK;
  ctx.font = "800 19px system-ui, sans-serif";
  ctx.fillText((p.vspeed >= 0 ? "+" : "") + Math.round(p.vspeed / 10) * 10, bx + 43, by + 42);
  bar(ctx, bx + 10, by + 56, 66, 10, p.throttle, "#e8542e", "THR");
  bar(ctx, bx + 10, by + 88, 66, 10, p.fuel / 100, p.fuel < 20 ? RED : "#c4e88a", "FUEL");
  // Wind readout under the altitude tape.
  const wx = W - 128, wy = H * 0.355 + Math.min(300, H * 0.36) + 16;
  panel(ctx, wx, wy, 106, 74, 0.5);
  ctx.textAlign = "center";
  ctx.fillStyle = CYAN; ctx.font = "700 11px system-ui, sans-serif";
  ctx.fillText("WIND", wx + 53, wy + 18);
  ctx.fillStyle = INK; ctx.font = "800 17px system-ui, sans-serif";
  ctx.fillText(String(s.weather.windDir).padStart(3, "0") + "°/" + Math.round(s.windKt) + "KT", wx + 53, wy + 42);
  ctx.fillStyle = GOLD; ctx.font = "700 12px system-ui, sans-serif";
  ctx.fillText(s.weather.name.toUpperCase(), wx + 53, wy + 62);
}

function bar(ctx, x, y, w, h, frac, color, label) {
  ctx.fillStyle = "rgba(255,255,255,0.14)";
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 5); ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.roundRect(x, y, Math.max(4, w * clamp(frac, 0, 1)), h, 5); ctx.fill();
  ctx.fillStyle = CYAN; ctx.font = "700 9px system-ui, sans-serif"; ctx.textAlign = "left";
  ctx.fillText(label, x, y - 3);
}

function drawFlightPath(ctx, W, H, s) {
  const p = s.plane;
  const cx = W / 2, cy = H * 0.44;
  // Pitch ladder, rolled against the bank.
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-p.bank * Math.PI / 180 * 0.82);
  ctx.strokeStyle = "rgba(159,232,255,0.75)"; ctx.lineWidth = 2;
  ctx.fillStyle = "rgba(159,232,255,0.9)";
  ctx.font = "700 12px system-ui, sans-serif"; ctx.textAlign = "center";
  for (const deg of [-20, -10, 10, 20]) {
    const y = -deg * 5.2 + p.pitch * 5.2;
    const wHalf = deg > 0 ? 92 : 92;
    ctx.beginPath();
    ctx.moveTo(-wHalf, y); ctx.lineTo(-34, y); ctx.lineTo(-34, y + (deg > 0 ? 9 : -9));
    ctx.moveTo(wHalf, y); ctx.lineTo(34, y); ctx.lineTo(34, y + (deg > 0 ? 9 : -9));
    ctx.stroke();
    ctx.fillText(String(Math.abs(deg)), -wHalf - 18, y + 4);
    ctx.fillText(String(Math.abs(deg)), wHalf + 18, y + 4);
  }
  ctx.restore();
  // Flight-path marker: where the velocity vector actually points.
  const fpmY = cy + clamp(-p.vspeed / 38, -70, 90);
  ctx.strokeStyle = GREEN; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(cx, fpmY, 13, 0, 7); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx - 34, fpmY); ctx.lineTo(cx - 15, fpmY);
  ctx.moveTo(cx + 15, fpmY); ctx.lineTo(cx + 34, fpmY);
  ctx.moveTo(cx, fpmY - 13); ctx.lineTo(cx, fpmY - 24);
  ctx.stroke();
  // Guidance arrow toward the next gate or the destination strip.
  if (s.targetBearing !== null) {
    const off = angDiff(s.targetBearing, p.heading);
    const ax = cx + clamp(off, -60, 60) * 7.2;
    const ay = H * 0.30;
    ctx.save(); ctx.translate(ax, ay); ctx.rotate(clamp(off, -60, 60) * Math.PI / 180 * 0.7);
    ctx.fillStyle = GOLD;
    ctx.beginPath(); ctx.moveTo(0, -17); ctx.lineTo(11, 10); ctx.lineTo(0, 3); ctx.lineTo(-11, 10);
    ctx.closePath(); ctx.fill();
    ctx.restore();
    ctx.fillStyle = GOLD; ctx.font = "800 15px system-ui, sans-serif"; ctx.textAlign = "center";
    ctx.fillText(s.targetLabel + "  " + (s.targetDist / 1000).toFixed(1) + " km", cx, H * 0.30 + 38);
  }
}

function drawContractCard(ctx, W, H, s) {
  if (!s.contract) return;
  const c = s.contract;
  const x = 22, y = 16, w = 368, h = 128;
  panel(ctx, x, y, w, h, 0.58);
  ctx.textAlign = "left";
  ctx.fillStyle = GOLD; ctx.font = "800 13px system-ui, sans-serif";
  ctx.fillText("CONTRACT " + c.id + " / " + CONTRACTS.length + (c.fragile ? "  ·  FRAGILE" : ""), x + 16, y + 26);
  ctx.fillStyle = INK; ctx.font = "800 20px system-ui, sans-serif";
  ctx.fillText(s.home.name + "  →  " + s.dest.name, x + 16, y + 54);
  ctx.fillStyle = CYAN; ctx.font = "600 15px system-ui, sans-serif";
  ctx.fillText(c.cargo + " for " + c.sender, x + 16, y + 78);
  // Gate pips + clock + pay.
  for (let i = 0; i < c.gates; i++) {
    const gx = x + 22 + i * 27, gy = y + 102;
    ctx.strokeStyle = i < s.nextGate ? GREEN : i === s.nextGate ? GOLD : "rgba(234,246,255,0.45)";
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(gx, gy, 9, 0, 7); ctx.stroke();
    if (s.gates[i] && s.gates[i].bullseye) {
      ctx.fillStyle = GOLD;
      ctx.beginPath(); ctx.arc(gx, gy, 3.6, 0, 7); ctx.fill();
    }
  }
  ctx.fillStyle = INK; ctx.font = "800 16px system-ui, sans-serif"; ctx.textAlign = "right";
  const mm = Math.floor(s.elapsed / 60), ss = Math.floor(s.elapsed % 60);
  ctx.fillText(mm + ":" + String(ss).padStart(2, "0") + "   $" + c.pay, x + w - 16, y + 108);
  void W; void H;
}

function drawMinimap(ctx, W, H, s) {
  const size = Math.min(248, W * 0.2);
  const x = W - size - 22, y = 16;
  panel(ctx, x, y, size, size + 30, 0.55);
  ctx.fillStyle = CYAN; ctx.font = "700 11px system-ui, sans-serif"; ctx.textAlign = "left";
  ctx.fillText("CHART · 12 AIRFIELDS", x + 12, y + 19);
  const mx = (wx) => x + 10 + (wx / 14000) * (size - 20);
  const my = (wy) => y + 28 + (wy / 14000) * (size - 16);
  // Coast shading on the west edge.
  ctx.fillStyle = "rgba(46,111,142,0.5)";
  ctx.beginPath(); ctx.roundRect(x + 8, y + 26, size * 0.2, size - 12, 8); ctx.fill();
  // Route line + gates.
  if (s.contract) {
    ctx.strokeStyle = "rgba(255,215,106,0.75)"; ctx.lineWidth = 2;
    ctx.setLineDash([5, 4]);
    ctx.beginPath(); ctx.moveTo(mx(s.home.x), my(s.home.y));
    for (const g of s.gates) ctx.lineTo(mx(g.x), my(g.y));
    ctx.lineTo(mx(s.dest.x), my(s.dest.y)); ctx.stroke();
    ctx.setLineDash([]);
    s.gates.forEach((g, i) => {
      ctx.strokeStyle = g.done ? GREEN : i === s.nextGate ? GOLD : CYAN;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(mx(g.x), my(g.y), 5, 0, 7); ctx.stroke();
    });
  }
  for (const f of AIRFIELDS) {
    const isDest = s.dest && f.id === s.dest.id;
    const isHome = s.home && f.id === s.home.id;
    ctx.fillStyle = isDest ? GOLD : isHome ? GREEN : "#cfe2ea";
    ctx.beginPath(); ctx.arc(mx(f.x), my(f.y), isDest || isHome ? 5 : 3.4, 0, 7); ctx.fill();
    ctx.fillStyle = "rgba(234,246,255,0.85)";
    ctx.font = "700 9.5px system-ui, sans-serif"; ctx.textAlign = "center";
    ctx.fillText(f.id, mx(f.x), my(f.y) - 8);
  }
  // Own ship: a little arrow on the heading.
  const px = mx(s.plane.x), py = my(s.plane.y);
  ctx.save(); ctx.translate(px, py); ctx.rotate(s.plane.heading * Math.PI / 180);
  ctx.fillStyle = "#ffffff";
  ctx.beginPath(); ctx.moveTo(0, -9); ctx.lineTo(6, 7); ctx.lineTo(0, 3); ctx.lineTo(-6, 7);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  void H;
}

function drawWarnings(ctx, W, H, s) {
  const p = s.plane;
  const warns = [];
  if (p.stalled) warns.push(["STALL — NOSE DOWN, ADD POWER", RED]);
  if (p.fuel < 18 && p.fuel > 0) warns.push(["LOW FUEL — LAND AND REFUEL (T)", GOLD]);
  if (p.fuel <= 0) warns.push(["ENGINE STARVED — GLIDE TO A STRIP", RED]);
  if (!p.onGround && p.alt < 420 && p.vspeed < -650) warns.push(["SINK RATE", RED]);
  if (!p.gear && !p.onGround && p.alt < 700) warns.push(["GEAR UP — PRESS G", GOLD]);
  warns.forEach(([txt, col], i) => {
    const y = H * 0.62 + i * 40;
    ctx.font = "800 21px system-ui, sans-serif"; ctx.textAlign = "center";
    const tw = ctx.measureText(txt).width;
    ctx.fillStyle = "rgba(30,8,6,0.62)";
    ctx.beginPath(); ctx.roundRect(W / 2 - tw / 2 - 18, y - 26, tw + 36, 38, 10); ctx.fill();
    ctx.strokeStyle = col; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.roundRect(W / 2 - tw / 2 - 18, y - 26, tw + 36, 38, 10); ctx.stroke();
    ctx.fillStyle = col;
    ctx.fillText(txt, W / 2, y + 1);
  });
}

// ---------- full-screen cards: menu, help, debrief ----------

export function drawMenu(ctx, W, H, s) {
  ctx.fillStyle = "rgba(5,13,22,0.44)";
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = "center";
  ctx.fillStyle = GOLD;
  ctx.font = "800 21px system-ui, sans-serif";
  ctx.fillText("THE MAIL MUST FLY · EST. 1962", W / 2, H * 0.13);
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 " + Math.min(96, W * 0.062) + "px system-ui, sans-serif";
  ctx.fillText("MONSOON POSTMAN", W / 2, H * 0.13 + Math.min(96, W * 0.062));
  ctx.fillStyle = CYAN;
  ctx.font = "700 22px system-ui, sans-serif";
  ctx.fillText("48 mail contracts · 12 airfields · 8 weathers · 9 aircraft systems · 120 route stamps", W / 2, H * 0.13 + Math.min(96, W * 0.062) + 44);
  // Contract board: six offers, arrow keys + Enter, or click.
  const offers = s.offers;
  const bw = Math.min(1060, W * 0.86), bx = W / 2 - bw / 2;
  let by = H * 0.40;
  ctx.textAlign = "left";
  offers.forEach((c, i) => {
    const sel = i === s.menuIndex;
    const home = AIRFIELDS.find((a) => a.id === c.from);
    const dest = AIRFIELDS.find((a) => a.id === c.to);
    const wx = WEATHERS.find((w) => w.id === c.weather);
    panel(ctx, bx, by, bw, 62, sel ? 0.82 : 0.55);
    if (sel) {
      ctx.strokeStyle = GOLD; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.roundRect(bx, by, bw, 62, 12); ctx.stroke();
    }
    ctx.fillStyle = sel ? GOLD : CYAN;
    ctx.font = "800 15px system-ui, sans-serif";
    ctx.fillText("#" + c.id, bx + 18, by + 38);
    ctx.fillStyle = "#ffffff"; ctx.font = "800 21px system-ui, sans-serif";
    ctx.fillText(home.name + " → " + dest.name, bx + 74, by + 38);
    ctx.fillStyle = INK; ctx.font = "600 16px system-ui, sans-serif";
    ctx.fillText(c.cargo + " · " + c.gates + " gates · " + wx.name + (c.fragile ? " · FRAGILE" : ""), bx + 470, by + 38);
    ctx.fillStyle = GREEN; ctx.font = "800 21px system-ui, sans-serif"; ctx.textAlign = "right";
    ctx.fillText("$" + c.pay, bx + bw - 20, by + 38);
    ctx.textAlign = "left";
    by += 74;
  });
  ctx.textAlign = "center";
  ctx.fillStyle = INK; ctx.font = "700 18px system-ui, sans-serif";
  ctx.fillText("↑ ↓ choose contract · ENTER fly · F free flight · H help · stamps " +
    s.stampCount + " / " + STAMP_PAIRS.length + " · bank $" + s.bank, W / 2, by + 34);
}

export function drawHelp(ctx, W, H) {
  ctx.fillStyle = "rgba(5,13,22,0.72)";
  ctx.fillRect(0, 0, W, H);
  const bw = Math.min(880, W * 0.9), bh = Math.min(640, H * 0.88);
  const bx = W / 2 - bw / 2, by = H / 2 - bh / 2;
  panel(ctx, bx, by, bw, bh, 0.92);
  ctx.textAlign = "center";
  ctx.fillStyle = GOLD; ctx.font = "900 34px system-ui, sans-serif";
  ctx.fillText("HOW TO FLY THE MAIL", W / 2, by + 56);
  const lines = [
    ["↑ ↓ / W S", "pitch (pull up / push down)"],
    ["← → / A D", "bank and turn"],
    ["Q / E", "rudder — steer on the ground, skid in the air"],
    ["SHIFT / CTRL", "throttle up / down"],
    ["F", "flaps 0° → 15° → 30° (slower stall, more drag)"],
    ["G", "landing gear up / down"],
    ["SPACE", "wheel brakes"],
    ["C", "chase view ⇄ cockpit with six lit gauges"],
    ["M", "mouse yoke on / off"],
    ["1 – 8", "change weather mid-flight"],
    ["T", "refuel on a runway"],
    ["P / R / H", "pause · restart contract · this help"],
    ["", ""],
    ["JOB", "Take off, thread every gold MAIL GATE in order"],
    ["", "(centre hits are bullseyes and build the combo),"],
    ["", "then land on the destination runway, aligned,"],
    ["", "gentle sink, on the centreline. Fragile cargo"],
    ["", "forgives nothing. Earn the route stamp, bank the pay."],
  ];
  ctx.textAlign = "left";
  lines.forEach(([k, v], i) => {
    const y = by + 104 + i * 27;
    ctx.fillStyle = GOLD; ctx.font = "800 17px system-ui, sans-serif";
    ctx.fillText(k, bx + 70, y);
    ctx.fillStyle = INK; ctx.font = "600 17px system-ui, sans-serif";
    ctx.fillText(v, bx + 300, y);
  });
  ctx.textAlign = "center";
  ctx.fillStyle = CYAN; ctx.font = "700 16px system-ui, sans-serif";
  ctx.fillText("press H or ENTER to close", W / 2, by + bh - 26);
}

export function drawDebrief(ctx, W, H, s) {
  const d = s.debrief;
  ctx.fillStyle = "rgba(5,13,22,0.5)";
  ctx.fillRect(0, 0, W, H);
  const bw = Math.min(760, W * 0.88), bh = 560;
  const bx = W / 2 - bw / 2, by = H / 2 - bh / 2;
  panel(ctx, bx, by, bw, bh, 0.94);
  ctx.textAlign = "center";
  ctx.fillStyle = GOLD; ctx.font = "800 16px system-ui, sans-serif";
  ctx.fillText("DELIVERY DEBRIEF · CONTRACT " + d.contract.id, W / 2, by + 48);
  ctx.fillStyle = "#ffffff"; ctx.font = "900 44px system-ui, sans-serif";
  ctx.fillText(d.headline, W / 2, by + 100);
  // Big medal disc.
  const mx = bx + 150, my = by + 250;
  const medalCol = { S: "#ffd76a", A: "#cfe2ea", B: "#e8a86a", C: "#9fe8ff", D: "#8a9aa2" }[d.grade] || GOLD;
  ctx.fillStyle = medalCol;
  ctx.beginPath(); ctx.arc(mx, my, 82, 0, 7); ctx.fill();
  ctx.strokeStyle = "rgba(6,16,26,0.5)"; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(mx, my, 68, 0, 7); ctx.stroke();
  ctx.fillStyle = "#16242e"; ctx.font = "900 84px system-ui, sans-serif";
  ctx.fillText(d.grade, mx, my + 30);
  ctx.fillStyle = INK; ctx.font = "800 19px system-ui, sans-serif";
  ctx.fillText(d.title, mx, my + 122);
  // Score lines.
  ctx.textAlign = "left";
  const rows = [
    ["Gates threaded", d.gatesHit + " / " + d.contract.gates + "  (" + d.bullseyes + " bullseyes)"],
    ["Touchdown", d.touch.word + " · sink " + d.touch.sink + " ft/min"],
    ["Centreline", Math.abs(d.touch.across) + " m off · alignment " + d.touch.align + "°"],
    ["Flight time", Math.floor(d.elapsed / 60) + ":" + String(Math.floor(d.elapsed % 60)).padStart(2, "0") + "  (par " + Math.floor(d.contract.par / 60) + ":" + String(d.contract.par % 60).padStart(2, "0") + ")"],
    ["Route stamp", d.stamp],
    ["Pay banked", "$" + d.paid + "  of  $" + d.contract.pay],
    ["Bank total", "$" + d.bank],
  ];
  rows.forEach(([k, v], i) => {
    const y = by + 176 + i * 44;
    ctx.fillStyle = CYAN; ctx.font = "700 16px system-ui, sans-serif";
    ctx.fillText(k.toUpperCase(), bx + 290, y);
    ctx.fillStyle = "#ffffff"; ctx.font = "800 21px system-ui, sans-serif";
    ctx.fillText(v, bx + 290, y + 26);
  });
  ctx.textAlign = "center";
  ctx.fillStyle = GOLD; ctx.font = "800 19px system-ui, sans-serif";
  ctx.fillText("ENTER — next contract board · R — fly it again", W / 2, by + bh - 34);
}
