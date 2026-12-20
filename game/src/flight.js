// flight.js — the nine aircraft systems, each one a named, working part:
// 1 throttle & engine, 2 lift & stall, 3 bank-to-turn coordination,
// 4 rudder, 5 three-stage flaps, 6 retractable gear, 7 wheel brakes,
// 8 fuel burn & refuel, 9 wind, gust and turbulence. Plus ground roll,
// touchdown grading and the crash rules that make landing a skill.

export const SYSTEMS = [
  "throttle & engine", "lift & stall", "bank-to-turn", "rudder",
  "3-stage flaps", "retractable gear", "wheel brakes", "fuel burn",
  "wind & gust",
];

const D2R = Math.PI / 180;

export function newPlane(field) {
  return {
    x: field.x - Math.sin(field.rwy * D2R) * 420,
    y: field.y + Math.cos(field.rwy * D2R) * 420,
    alt: field.elev,          // feet
    heading: field.rwy,       // degrees, 0 = north
    speed: 0,                 // knots
    vspeed: 0,                // feet per minute
    pitch: 0, bank: 0,        // degrees, smoothed control surfaces
    throttle: 0,              // 0..1
    flaps: 0,                 // 0, 1, 2
    gear: true,
    brake: false,
    fuel: 100,                // percent
    stalled: false,
    onGround: true,
    prop: 0,                  // propeller angle for the renderer
    aileron: 0, elevator: 0, rudder: 0,
    shake: 0,
  };
}

// One physics step. input: {pitch:-1..1, roll:-1..1, rudder:-1..1,
// throttleDelta, brake}. weather supplies wind/gust; t is seconds.
export function stepPlane(p, input, weather, dt, t) {
  const gust = weather.gust * (0.5 + 0.5 * Math.sin(t * 0.9 + Math.sin(t * 0.37) * 2));
  const windKt = weather.wind + gust;
  const windRad = weather.windDir * D2R;

  // 1. Throttle and engine: spool is lazy, top speed ~168 kt clean.
  p.throttle = clamp(p.throttle + input.throttleDelta * dt * 0.55, 0, 1);
  const flapDrag = p.flaps * 9, gearDrag = p.gear ? 7 : 0;
  const drag = 0.0031 * p.speed * p.speed + flapDrag + gearDrag + Math.abs(p.bank) * 0.12;
  const thrust = p.throttle * (p.fuel > 0 ? 68 : 0);
  const climbCost = p.vspeed > 0 ? p.vspeed / 260 : p.vspeed / 900;
  p.speed = Math.max(0, p.speed + (thrust - drag - climbCost) * dt * 1.9);

  // 8. Fuel burn: full throttle drinks, idle sips; empty means glide.
  if (p.throttle > 0.02) p.fuel = Math.max(0, p.fuel - dt * (0.06 + p.throttle * 0.34));

  // Control surfaces ease toward the pilot's hands.
  p.aileron = ease(p.aileron, input.roll, dt * 6);
  p.elevator = ease(p.elevator, input.pitch, dt * 6);
  p.rudder = ease(p.rudder, input.rudder, dt * 6);
  p.bank = ease(p.bank, input.roll * 52, dt * 2.6);
  p.pitch = ease(p.pitch, input.pitch * 17, dt * 2.2);

  // 2. Lift and stall: flaps lower the stall speed, bank raises it.
  const stallKt = (52 - p.flaps * 7) * (1 + Math.abs(p.bank) / 130);
  p.stalled = !p.onGround && p.speed < stallKt;
  const lift = clamp(p.speed / 95, 0, 1.25);

  if (p.onGround) {
    // Ground roll: steering with rudder, brakes bite, lift-off at ~62 kt
    // with a pull, or 78 kt by itself.
    p.heading = norm(p.heading + input.rudder * dt * clamp(p.speed / 6, 0, 9));
    p.vspeed = 0;
    if (p.brake) p.speed = Math.max(0, p.speed - dt * 26);
    const liftOff = input.pitch > 0.25 ? 60 - p.flaps * 5 : 80;
    if (p.speed > liftOff && input.pitch >= -0.1) {
      p.onGround = false;
      p.vspeed = 320;
    }
  } else {
    // 3. Bank turns the nose; 4. rudder adds a flat skid.
    const turnRate = Math.tan(p.bank * D2R) * 1091 / Math.max(p.speed, 40);
    p.heading = norm(p.heading + (turnRate + input.rudder * 4.5) * dt);
    // Vertical: pitch trades speed for height; a stall drops the nose.
    let targetVs = p.pitch * 138 * lift - (1 - lift) * 900;
    if (p.stalled) targetVs = -1450 - (stallKt - p.speed) * 26;
    p.vspeed = ease(p.vspeed, targetVs, dt * 1.8);
    p.alt += (p.vspeed / 60) * dt;
    if (p.stalled) p.pitch = ease(p.pitch, -13, dt * 1.6);
  }

  // 9. Wind pushes the airframe over the ground; turbulence shakes it.
  const headRad = p.heading * D2R;
  const groundKt = p.speed;
  const vx = Math.sin(headRad) * groundKt - Math.sin(windRad) * windKt * (p.onGround ? 0.15 : 1);
  const vy = -Math.cos(headRad) * groundKt + Math.cos(windRad) * windKt * (p.onGround ? 0.15 : 1);
  const ktToMs = 0.514;
  p.x += vx * ktToMs * dt * 2.1;   // chart metres, tuned so routes feel right
  p.y += vy * ktToMs * dt * 2.1;
  p.x = clamp(p.x, 200, 13800);
  p.y = clamp(p.y, 200, 13800);
  p.shake = p.stalled ? 1 : clamp((windKt - 12) / 26, 0, 0.7) * (p.onGround ? 0.2 : 1);
  p.prop += dt * (4 + p.throttle * 46);
  return { windKt, stallKt };
}

// Touchdown grading: sink rate, centreline offset, alignment and speed
// each earn their share; fragile cargo doubles the sink penalty.
export function gradeTouchdown(p, field, fragile) {
  const sink = Math.abs(Math.min(p.vspeed, 0));
  const dx = p.x - field.x, dy = p.y - field.y;
  const rwyRad = field.rwy * D2R;
  const along = dx * Math.sin(rwyRad) - dy * Math.cos(rwyRad);
  const across = dx * Math.cos(rwyRad) + dy * Math.sin(rwyRad);
  let align = Math.abs(((p.heading - field.rwy + 540) % 360) - 180);
  align = Math.min(align, Math.abs(align - 180));
  const sinkScore = clamp(1 - sink / (fragile ? 520 : 780), 0, 1);
  const centreScore = clamp(1 - Math.abs(across) / 240, 0, 1);
  const alignScore = clamp(1 - align / 38, 0, 1);
  const speedScore = clamp(1 - Math.abs(p.speed - 68) / 70, 0, 1);
  const total = sinkScore * 0.4 + centreScore * 0.25 + alignScore * 0.2 + speedScore * 0.15;
  const word = total > 0.9 ? "GREASED IT" : total > 0.75 ? "SMOOTH" :
    total > 0.55 ? "FIRM" : total > 0.35 ? "HEAVY" : "CARGO COMPLAINT";
  return { total, word, sink: Math.round(sink), across: Math.round(across),
           align: Math.round(align), along: Math.round(along) };
}

export function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
export function ease(cur, target, k) { return cur + (target - cur) * clamp(k, 0, 1); }
export function norm(h) { return ((h % 360) + 360) % 360; }
export function angDiff(a, b) { return ((a - b + 540) % 360) - 180; }
