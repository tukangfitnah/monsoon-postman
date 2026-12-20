// main.js — game state machine (menu board, flight, pause, help,
// debrief), keyboard + mouse-yoke input, contract flow from take-off
// through ring gates to a graded touchdown, stamp book and bank in
// localStorage, traffic, and the deterministic ?shot= scenes the
// screenshots are rendered from.

import { AIRFIELDS, CONTRACTS, WEATHERS, MEDALS, gatesFor, fieldById, weatherById } from "./world.js";
import { newPlane, stepPlane, gradeTouchdown, clamp, angDiff } from "./flight.js";
import { drawScene } from "./render.js";
import { drawHud, drawMenu, drawHelp, drawDebrief } from "./hud.js";
import { SoundBank } from "./audio.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
let W = 1280, H = 720;
function resize() {
  W = canvas.width = window.innerWidth;
  H = canvas.height = window.innerHeight;
}
window.addEventListener("resize", resize);
resize();

const sound = new SoundBank();
const store = {
  get(k, d) { try { const v = localStorage.getItem("monsoon-postman-" + k); return v === null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem("monsoon-postman-" + k, JSON.stringify(v)); } catch { /* private mode */ } },
};

const state = {
  mode: "menu",            // menu | fly | debrief
  paused: false, help: false,
  t: 0, elapsed: 0,
  plane: newPlane(AIRFIELDS[0]),
  weather: WEATHERS[1],
  windKt: 9,
  contract: null, home: AIRFIELDS[0], dest: null,
  gates: [], nextGate: 0, combo: 0, bullseyes: 0,
  camera: "chase",
  mouseYoke: false, mouseX: 0, mouseY: 0,
  message: "", messageUntil: 0,
  bank: store.get("bank", 0),
  stamps: store.get("stamps", {}),
  menuIndex: 0, offers: [],
  debrief: null,
  traffic: [],
  shot: new URLSearchParams(location.search).get("shot"),
};
state.stampCount = Object.keys(state.stamps).length;

function makeOffers() {
  const base = Math.floor(Date.now() / 86400000) + state.bank;
  state.offers = [];
  for (let i = 0; i < 6; i++) state.offers.push(CONTRACTS[(base + i * 7) % CONTRACTS.length]);
}
makeOffers();

function makeTraffic() {
  const colors = ["#e8542e", "#2e6ae8", "#e8c42e", "#7a3ae8", "#2ea86a"];
  state.traffic = colors.map((color, i) => ({
    x: 2000 + i * 2400, y: 3000 + (i * 1731) % 8000,
    alt: 1800 + i * 420, heading: (i * 67) % 360, speed: 105 + i * 9,
    color, phase: i * 1.37,
  }));
}
makeTraffic();

function say(msg, secs = 3.2) {
  state.message = msg;
  state.messageUntil = state.t + secs;
}

function startContract(contract) {
  state.contract = contract;
  state.home = fieldById(contract.from);
  state.dest = fieldById(contract.to);
  state.weather = weatherById(contract.weather);
  state.gates = gatesFor(contract);
  state.nextGate = 0; state.combo = 0; state.bullseyes = 0;
  state.plane = newPlane(state.home);
  state.elapsed = 0;
  state.mode = "fly"; state.paused = false;
  say("CONTRACT " + contract.id + " — " + contract.cargo.toUpperCase() + " TO " + state.dest.name.toUpperCase(), 4.5);
}

function startFreeFlight() {
  state.contract = null;
  state.home = AIRFIELDS[0]; state.dest = null;
  state.gates = []; state.nextGate = 0;
  state.weather = WEATHERS[1];
  state.plane = newPlane(state.home);
  state.plane.alt = 1600; state.plane.speed = 118; state.plane.throttle = 0.72;
  state.plane.onGround = false; state.plane.gear = false;
  state.elapsed = 0; state.mode = "fly";
  say("FREE FLIGHT — 12 AIRFIELDS, NO CLOCK, NO CARGO", 4);
}

// ---------- input ----------
const keys = new Set();
window.addEventListener("keydown", (e) => {
  sound.ensure();
  const k = e.key.toLowerCase();
  if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(k)) e.preventDefault();
  if (e.repeat) { keys.add(k); return; }
  keys.add(k);
  if (state.help) {
    if (k === "h" || k === "enter" || k === "escape") state.help = false;
    return;
  }
  if (k === "h") { state.help = true; return; }
  if (state.mode === "menu") {
    if (k === "arrowdown" || k === "s") { state.menuIndex = (state.menuIndex + 1) % state.offers.length; sound.click(); }
    if (k === "arrowup" || k === "w") { state.menuIndex = (state.menuIndex + state.offers.length - 1) % state.offers.length; sound.click(); }
    if (k === "enter") startContract(state.offers[state.menuIndex]);
    if (k === "f") startFreeFlight();
    return;
  }
  if (state.mode === "debrief") {
    if (k === "enter") { state.mode = "menu"; makeOffers(); }
    if (k === "r" && state.contract) startContract(state.contract);
    return;
  }
  // flying
  const p = state.plane;
  if (k === "c") { state.camera = state.camera === "chase" ? "cockpit" : "chase"; say(state.camera.toUpperCase() + " VIEW", 1.6); }
  if (k === "m") { state.mouseYoke = !state.mouseYoke; say("MOUSE YOKE " + (state.mouseYoke ? "ON" : "OFF"), 1.8); }
  if (k === "p") state.paused = !state.paused;
  if (k === "f") { p.flaps = (p.flaps + 1) % 3; say("FLAPS " + p.flaps * 15 + "°", 1.4); sound.click(); }
  if (k === "g") {
    if (p.onGround) say("GEAR STAYS DOWN ON THE GROUND", 1.8);
    else { p.gear = !p.gear; say("GEAR " + (p.gear ? "DOWN" : "UP"), 1.4); sound.click(); }
  }
  if (k === "t") {
    if (p.onGround && p.speed < 4) { p.fuel = 100; say("REFUELLED — TANKS FULL", 2.2); }
    else say("LAND AND STOP TO REFUEL", 2);
  }
  if (k === "r") { if (state.contract) startContract(state.contract); else startFreeFlight(); }
  if (k === "escape") { state.mode = "menu"; makeOffers(); }
  const wi = ["1", "2", "3", "4", "5", "6", "7", "8"].indexOf(k);
  if (wi >= 0) { state.weather = WEATHERS[wi]; say(state.weather.name.toUpperCase(), 2); }
});
window.addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()));
canvas.addEventListener("mousemove", (e) => {
  state.mouseX = (e.clientX / W - 0.5) * 2;
  state.mouseY = (e.clientY / H - 0.5) * 2;
});
canvas.addEventListener("click", (e) => {
  sound.ensure();
  if (state.mode !== "menu") return;
  const bw = Math.min(1060, W * 0.86), bx = W / 2 - bw / 2;
  let by = H * 0.40;
  for (let i = 0; i < state.offers.length; i++) {
    if (e.clientX >= bx && e.clientX <= bx + bw && e.clientY >= by && e.clientY <= by + 62) {
      if (state.menuIndex === i) startContract(state.offers[i]);
      else state.menuIndex = i;
      return;
    }
    by += 74;
  }
});

function readInput() {
  const input = { pitch: 0, roll: 0, rudder: 0, throttleDelta: 0, brake: false };
  if (keys.has("arrowup") || keys.has("w")) input.pitch += 1;
  if (keys.has("arrowdown") || keys.has("s")) input.pitch -= 1;
  if (keys.has("arrowleft") || keys.has("a")) input.roll -= 1;
  if (keys.has("arrowright") || keys.has("d")) input.roll += 1;
  if (keys.has("q")) input.rudder -= 1;
  if (keys.has("e")) input.rudder += 1;
  if (keys.has("shift")) input.throttleDelta += 1;
  if (keys.has("control")) input.throttleDelta -= 1;
  if (keys.has(" ")) input.brake = true;
  if (state.mouseYoke) {
    input.roll = clamp(state.mouseX * 1.5, -1, 1);
    input.pitch = clamp(-state.mouseY * 1.5, -1, 1);
  }
  return input;
}

// ---------- world logic ----------
function nearestField(x, y) {
  let best = null, bd = 1e9;
  for (const f of AIRFIELDS) {
    const d = Math.hypot(f.x - x, f.y - y);
    if (d < bd) { bd = d; best = f; }
  }
  return { field: best, dist: bd };
}

function groundAlt(x, y) {
  const { field, dist } = nearestField(x, y);
  if (dist < 1100) return field.elev;
  // Rolling country between the strips; the sea to the west is flat.
  if (x < 1500) return 0;
  return 140 + 90 * Math.sin(x / 1900) * Math.cos(y / 1700);
}

function checkGates() {
  if (!state.contract || state.nextGate >= state.gates.length) return;
  const gate = state.gates[state.nextGate];
  const p = state.plane;
  const horiz = Math.hypot(gate.x - p.x, gate.y - p.y);
  const vert = Math.abs(gate.alt - p.alt);
  if (horiz < gate.r && vert < 430 && !p.onGround) {
    gate.done = true;
    gate.bullseye = horiz < 105 && vert < 150;
    state.combo += 1;
    if (gate.bullseye) state.bullseyes += 1;
    sound.gate(state.combo, gate.bullseye);
    state.nextGate += 1;
    if (state.nextGate >= state.gates.length) {
      say("ALL GATES — LAND AT " + state.dest.name.toUpperCase() + " RWY " +
        String(state.dest.rwy / 10).padStart(2, "0"), 4.5);
    } else {
      say((gate.bullseye ? "BULLSEYE! " : "GATE " + state.nextGate + " CLEAR — ") +
        "COMBO ×" + state.combo, 2.6);
    }
  }
}

function touchdown() {
  const p = state.plane;
  const { field, dist } = nearestField(p.x, p.y);
  const hard = p.vspeed < -780 || Math.abs(p.bank) > 26 || !p.gear;
  sound.thump(hard);
  if (hard || dist > 1150) {
    say(!p.gear ? "BELLY LANDING — THE MAIL SURVIVED, THE PAINT DID NOT" :
      dist > 1150 ? "ROUGH FIELD LANDING — TAXI TO A STRIP, OR PRESS R" :
      "HEAVY ARRIVAL — CARGO COMPLAINT FILED", 5);
    p.speed = Math.min(p.speed, 26);
    p.onGround = true; p.vspeed = 0; p.alt = groundAlt(p.x, p.y);
    state.combo = 0;
    return;
  }
  const touch = gradeTouchdown(p, field, state.contract ? state.contract.fragile : false);
  p.onGround = true; p.vspeed = 0; p.alt = field.elev;
  if (state.contract && field.id === state.dest.id && state.nextGate >= state.gates.length) {
    finishContract(touch);
  } else if (state.contract && field.id === state.dest.id) {
    say("RIGHT STRIP, GATES STILL OPEN — TAKE OFF AND THREAD THEM", 4.5);
  } else {
    say("LANDED AT " + field.name.toUpperCase() + " — " + touch.word +
      " · PRESS T TO REFUEL", 4);
  }
}

function finishContract(touch) {
  const c = state.contract;
  const gateScore = state.nextGate / c.gates;
  const timeScore = clamp(1.25 - state.elapsed / (c.par * 1.6), 0, 1);
  const total = gateScore * 0.34 + touch.total * 0.42 + timeScore * 0.14 +
    (state.bullseyes / c.gates) * 0.10;
  const medal = MEDALS.find((m) => total >= m.need) || MEDALS[MEDALS.length - 1];
  const paid = Math.round(c.pay * clamp(0.35 + total * 0.75, 0, 1.1));
  state.bank += paid;
  store.set("bank", state.bank);
  const pair = c.from + ">" + c.to;
  const prev = state.stamps[pair];
  const rank = { S: 5, A: 4, B: 3, C: 2, D: 1 };
  let stamp;
  if (!prev) { state.stamps[pair] = medal.grade; stamp = "NEW STAMP — " + pair + " in " + medal.grade + " ink"; }
  else if (rank[medal.grade] > rank[prev]) { state.stamps[pair] = medal.grade; stamp = "STAMP UPGRADED " + prev + " → " + medal.grade; }
  else stamp = pair + " already stamped " + prev;
  store.set("stamps", state.stamps);
  state.stampCount = Object.keys(state.stamps).length;
  state.debrief = {
    contract: c, grade: medal.grade, title: medal.title,
    headline: total > 0.85 ? "DELIVERED IN STYLE" : total > 0.6 ? "DELIVERED" : "DELIVERED, EVENTUALLY",
    gatesHit: state.nextGate, bullseyes: state.bullseyes,
    touch, elapsed: state.elapsed, paid, bank: state.bank, stamp,
  };
  state.mode = "debrief";
  sound.fanfare(medal.grade);
}

function update(dt) {
  state.t += dt;
  for (const ac of state.traffic) {
    const r = ac.heading * Math.PI / 180;
    ac.x += Math.sin(r) * ac.speed * dt * 1.05;
    ac.y -= Math.cos(r) * ac.speed * dt * 1.05;
    ac.heading = (ac.heading + Math.sin(state.t * 0.11 + ac.phase) * dt * 4 + 360) % 360;
    if (ac.x < 300 || ac.x > 13700 || ac.y < 300 || ac.y > 13700) ac.heading = (ac.heading + 140) % 360;
  }
  if (state.mode !== "fly" || state.paused || state.help) {
    sound.update(state.plane, false);
    return;
  }
  state.elapsed += dt;
  const input = readInput();
  state.plane.brake = input.brake;
  const wasGround = state.plane.onGround;
  const res = stepPlane(state.plane, input, state.weather, dt, state.t);
  state.windKt = res.windKt;
  if (wasGround && !state.plane.onGround) say("AIRBORNE — GEAR UP WITH G, GATES AHEAD", 3);
  checkGates();
  const p = state.plane;
  if (!p.onGround && p.alt <= groundAlt(p.x, p.y) + 1 && p.vspeed <= 0) touchdown();
  if (p.onGround) p.alt = groundAlt(p.x, p.y);
  sound.update(p, true);
}

function targetInfo() {
  const p = state.plane;
  let tx = null, ty = null, label = "";
  if (state.contract && state.nextGate < state.gates.length) {
    const g = state.gates[state.nextGate];
    tx = g.x; ty = g.y; label = "GATE " + (state.nextGate + 1);
  } else if (state.dest) {
    tx = state.dest.x; ty = state.dest.y; label = state.dest.name.toUpperCase();
  }
  if (tx === null) return { bearing: null, dist: 0, label: "" };
  const bearing = (Math.atan2(tx - p.x, -(ty - p.y)) * 180 / Math.PI + 360) % 360;
  return { bearing, dist: Math.hypot(tx - p.x, ty - p.y), label };
}

function frame(now) {
  requestAnimationFrame(frame);
  if (!frame.last) frame.last = now;
  let dt = Math.min(0.05, (now - frame.last) / 1000);
  frame.last = now;
  if (state.shot) dt = 0; // frozen deterministic scenes for screenshots
  update(dt || 0.0001);
  const target = targetInfo();
  const view = {
    ...state,
    targetBearing: target.bearing, targetDist: target.dist, targetLabel: target.label,
  };
  drawScene(ctx, W, H, view);
  if (state.mode === "fly") drawHud(ctx, W, H, view);
  if (state.mode === "menu") drawMenu(ctx, W, H, view);
  if (state.mode === "debrief") { drawHud(ctx, W, H, view); drawDebrief(ctx, W, H, view); }
  if (state.help) drawHelp(ctx, W, H);
  if (state.paused && state.mode === "fly") {
    ctx.fillStyle = "rgba(5,13,22,0.5)"; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#ffd76a"; ctx.font = "900 54px system-ui, sans-serif"; ctx.textAlign = "center";
    ctx.fillText("PAUSED", W / 2, H / 2);
    ctx.fillStyle = "#eaf6ff"; ctx.font = "700 20px system-ui, sans-serif";
    ctx.fillText("P to resume · H help · ESC contract board", W / 2, H / 2 + 44);
  }
}

// ---------- deterministic screenshot scenes ----------
// ?shot=board|gate|cockpit|night freezes a composed moment of the real
// game: same renderer, same HUD, no mock-ups.
function setupShot(name) {
  state.t = 42.5;
  if (name === "board") {
    const c = CONTRACTS[13];
    startContract(c);
    state.mode = "menu";
    state.offers = [CONTRACTS[13], CONTRACTS[22], CONTRACTS[5], CONTRACTS[31], CONTRACTS[40], CONTRACTS[2]];
    state.menuIndex = 0;
    state.bank = 1840; state.stampCount = 37;
    const p = state.plane;
    p.alt = 1900; p.speed = 128; p.throttle = 0.74; p.onGround = false; p.gear = false;
    p.heading = 96; p.bank = -14; p.pitch = 3;
    state.weather = weatherById("golden");
    return;
  }
  if (name === "gate") {
    startContract(CONTRACTS[22]);
    state.weather = weatherById("noon");
    const g = state.gates[0];
    const p = state.plane;
    const bearing = Math.atan2(g.x - state.home.x, -(g.y - state.home.y));
    p.x = g.x - Math.sin(bearing) * 1500;
    p.y = g.y + Math.cos(bearing) * 1500;
    p.alt = g.alt + 60; p.speed = 134; p.throttle = 0.78;
    p.heading = (bearing * 180 / Math.PI + 360) % 360;
    p.onGround = false; p.gear = false; p.bank = 17; p.pitch = 4;
    state.elapsed = 74;
    say("GATE 1 CLEAR — COMBO ×1", 99);
    return;
  }
  if (name === "cockpit") {
    startContract(CONTRACTS[5]);
    state.weather = weatherById("dawn");
    state.camera = "cockpit";
    state.nextGate = state.gates.length;
    state.gates.forEach((g) => { g.done = true; });
    state.bullseyes = 2;
    const d = state.dest, r = d.rwy * Math.PI / 180;
    const p = state.plane;
    p.x = d.x - Math.sin(r) * 1250;
    p.y = d.y + Math.cos(r) * 1250;
    p.alt = d.elev + 210; p.speed = 84; p.throttle = 0.34; // short final, runway fills the windscreen
    p.heading = d.rwy; p.onGround = false; p.gear = true; p.flaps = 2;
    p.pitch = -2; p.vspeed = -420;
    state.elapsed = 231;
    say("ALL GATES — LAND AT " + d.name.toUpperCase(), 99);
    return;
  }
  if (name === "night") {
    startContract(CONTRACTS[40]);
    state.weather = weatherById("night");
    const g = state.gates[Math.min(1, state.gates.length - 1)];
    state.nextGate = 1;
    if (state.gates[0]) { state.gates[0].done = true; state.gates[0].bullseye = true; }
    const p = state.plane;
    const bearing = Math.atan2(g.x - state.home.x, -(g.y - state.home.y));
    p.x = g.x - Math.sin(bearing) * 1750;
    p.y = g.y + Math.cos(bearing) * 1750;
    p.alt = g.alt + 120; p.speed = 121; p.throttle = 0.7;
    p.heading = (bearing * 180 / Math.PI + 360) % 360;
    p.onGround = false; p.gear = false; p.bank = -19; p.pitch = 5;
    state.elapsed = 158;
    say("BULLSEYE! COMBO ×1", 99);
  }
}
if (state.shot) setupShot(state.shot);
void angDiff;
requestAnimationFrame(frame);
