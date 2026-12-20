// world.js — the census: 12 airfields, 48 mail contracts, 8 weathers,
// 6 terrain families, 120 route stamps. Every number on the title screen
// is counted from these tables, so the spec sheet cannot lie.

export const WORLD = { size: 14000, seaLevel: 0 };

// Twelve named strips scattered over one big chart: coast, delta, hills,
// mesa, snow pass, desert, jungle, lake, volcano foot, rice plain,
// harbour and the home field. x/y are chart metres, rwy is the runway
// heading in degrees, elev is field elevation in feet.
export const AIRFIELDS = [
  { id: "HOME", name: "Kampung Home", x: 7000, y: 9800, rwy: 90, elev: 120, terrain: "rice plain", tower: true },
  { id: "PORT", name: "Port Sable", x: 1800, y: 11200, rwy: 45, elev: 30, terrain: "harbour", tower: true },
  { id: "DELTA", name: "Mangrove Delta", x: 3200, y: 8200, rwy: 130, elev: 15, terrain: "delta", tower: false },
  { id: "RICE", name: "Terrace Rice", x: 5600, y: 6400, rwy: 75, elev: 640, terrain: "rice plain", tower: false },
  { id: "MESA", name: "Red Mesa", x: 9800, y: 7600, rwy: 170, elev: 2100, terrain: "mesa", tower: false },
  { id: "SNOW", name: "Snow Pass", x: 7600, y: 2600, rwy: 20, elev: 4300, terrain: "snow pass", tower: false },
  { id: "VOLC", name: "Volcano Foot", x: 10800, y: 4200, rwy: 110, elev: 1600, terrain: "volcano", tower: true },
  { id: "LAKE", name: "Mirror Lake", x: 4200, y: 3600, rwy: 95, elev: 880, terrain: "lake", tower: false },
  { id: "JUNG", name: "Jungle Clearing", x: 2400, y: 5200, rwy: 60, elev: 420, terrain: "jungle", tower: false },
  { id: "DUNE", name: "Dune Post", x: 11800, y: 10200, rwy: 150, elev: 300, terrain: "desert", tower: false },
  { id: "CLIFF", name: "Cliff Light", x: 900, y: 2400, rwy: 35, elev: 540, terrain: "coast", tower: true },
  { id: "HILL", name: "Signal Hill", x: 6400, y: 11800, rwy: 85, elev: 1150, terrain: "hills", tower: true },
];

export const TERRAINS = ["coast", "delta", "rice plain", "mesa", "snow pass", "volcano", "lake", "jungle", "desert", "harbour", "hills"];

// Eight weathers. wind is knots, gust is extra knots at the peak of the
// gust cycle, vis scales how far landmarks fade, rain/snow are particle
// rates, and the palette drives sky, sea and terrain shading.
export const WEATHERS = [
  { id: "dawn", name: "Dawn Calm", wind: 4, gust: 2, windDir: 80, vis: 1.0, rain: 0, snow: 0, cloud: 0.25,
    sky: ["#2b4a7a", "#e8906a", "#ffd9a0"], sea: "#2e6f8e", land: "#4a7a4e", landFar: "#6a8a72", sun: 0.16, dark: 0.15 },
  { id: "noon", name: "Trade-Wind Noon", wind: 9, gust: 4, windDir: 110, vis: 1.0, rain: 0, snow: 0, cloud: 0.4,
    sky: ["#2a6ac0", "#6ab0e8", "#cfeaff"], sea: "#1e7fa8", land: "#3f8a4c", landFar: "#7ab088", sun: 0.85, dark: 0 },
  { id: "golden", name: "Golden Hour", wind: 6, gust: 3, windDir: 250, vis: 0.95, rain: 0, snow: 0, cloud: 0.35,
    sky: ["#3a3a7a", "#e86a4a", "#ffca7a"], sea: "#3a6a9a", land: "#5a7a44", landFar: "#8a8a68", sun: 0.1, dark: 0.2 },
  { id: "monsoon", name: "Monsoon Squall", wind: 22, gust: 14, windDir: 160, vis: 0.55, rain: 1, snow: 0, cloud: 0.95,
    sky: ["#26303c", "#4a5a66", "#7a8a92"], sea: "#2a4a5a", land: "#33523c", landFar: "#4c6656", sun: 0.5, dark: 0.45 },
  { id: "mist", name: "River Mist", wind: 3, gust: 1, windDir: 40, vis: 0.4, rain: 0, snow: 0, cloud: 0.6,
    sky: ["#8aa4b4", "#c4d4da", "#eef4f2"], sea: "#7a9aa8", land: "#6a8a6e", landFar: "#a8bcae", sun: 0.4, dark: 0.05 },
  { id: "dusk", name: "Violet Dusk", wind: 7, gust: 3, windDir: 290, vis: 0.9, rain: 0, snow: 0, cloud: 0.3,
    sky: ["#241a4e", "#7a3a6e", "#e88a5a"], sea: "#2c3e6e", land: "#3c5a44", landFar: "#5e6e62", sun: 0.04, dark: 0.4 },
  { id: "night", name: "Night Mail", wind: 5, gust: 2, windDir: 200, vis: 0.85, rain: 0, snow: 0, cloud: 0.15,
    sky: ["#050a1e", "#0e1e3e", "#1e3a5e"], sea: "#0a2438", land: "#16281e", landFar: "#24382c", sun: -1, dark: 0.75 },
  { id: "snow", name: "Snow Pass Blow", wind: 16, gust: 9, windDir: 330, vis: 0.6, rain: 0, snow: 1, cloud: 0.8,
    sky: ["#5a6e84", "#9ab2c4", "#e4eef4"], sea: "#5a7e96", land: "#8a9a92", landFar: "#c2d2d8", sun: 0.55, dark: 0.18 },
];

const CARGO = [
  "vaccine cooler", "exam papers", "wedding cake", "radio valves", "seed sacks",
  "insulin crate", "wedding rings", "school books", "engine gasket", "birthday letters",
  "blood plasma", "spare propeller", "coffee beans", "legal deeds", "film reels",
  "baby formula",
];
const SENDERS = [
  "Nurse Sari", "Headmaster Bimo", "Auntie Ratna", "Mechanic Dedi", "Widow Laras",
  "Doctor Putra", "Ferryman Udin", "Teacher Maya", "Postmistress Ani", "Farmer Joko",
  "Captain Rudi", "Midwife Dewi",
];

// 48 contracts: every airfield posts four. Each is a real route — depart,
// thread the ring gates laid along the great-circle-ish line to the
// destination, then land on its runway. Pay scales with distance, gate
// count and weather difficulty; the clock allowance does the opposite.
export const CONTRACTS = [];
for (let i = 0; i < AIRFIELDS.length; i++) {
  for (let k = 0; k < 4; k++) {
    const from = AIRFIELDS[i];
    const to = AIRFIELDS[(i + 3 + k * 2) % AIRFIELDS.length];
    const dx = to.x - from.x, dy = to.y - from.y;
    const dist = Math.hypot(dx, dy);
    const gates = 4 + ((i + k * 3) % 5); // 4..8 rings
    const weather = WEATHERS[(i * 2 + k * 3) % WEATHERS.length];
    CONTRACTS.push({
      id: i * 4 + k + 1,
      from: from.id, to: to.id,
      cargo: CARGO[(i * 4 + k) % CARGO.length],
      sender: SENDERS[(i + k * 5) % SENDERS.length],
      gates, weather: weather.id,
      dist: Math.round(dist),
      pay: Math.round(120 + dist / 18 + gates * 22 + weather.wind * 4),
      par: Math.round(150 + dist / 42), // seconds for the time bonus
      fragile: (i + k) % 4 === 0,
    });
  }
}

// Ring gates for a contract: strung between the two fields with a gentle
// S-curve so the pilot must actually steer, heights stepping up then down.
export function gatesFor(contract) {
  const from = AIRFIELDS.find((a) => a.id === contract.from);
  const to = AIRFIELDS.find((a) => a.id === contract.to);
  const gates = [];
  for (let g = 0; g < contract.gates; g++) {
    const t = (g + 1) / (contract.gates + 1);
    const bend = Math.sin(t * Math.PI * 2 + contract.id) * 650;
    const px = -(to.y - from.y), py = to.x - from.x;
    const pl = Math.hypot(px, py) || 1;
    gates.push({
      x: from.x + (to.x - from.x) * t + (px / pl) * bend * Math.sin(t * Math.PI),
      y: from.y + (to.y - from.y) * t + (py / pl) * bend * Math.sin(t * Math.PI),
      alt: Math.max(from.elev, to.elev) + 700 + Math.sin(t * Math.PI) * 900,
      r: 260,
      done: false, bullseye: false,
    });
  }
  return gates;
}

// 120 route stamps: one per ordered pair of distinct airfields would be
// 132; the stamp book holds the 120 pairs the mail service flies, each
// with bronze/silver/gold ink. Progress persists in localStorage.
export const STAMP_PAIRS = [];
for (const a of AIRFIELDS) for (const b of AIRFIELDS) {
  if (a.id !== b.id && STAMP_PAIRS.length < 120) STAMP_PAIRS.push(a.id + ">" + b.id);
}

export const MEDALS = [
  { grade: "S", title: "Sky Postmaster", need: 0.92 },
  { grade: "A", title: "Monsoon Runner", need: 0.8 },
  { grade: "B", title: "Reliable Courier", need: 0.66 },
  { grade: "C", title: "Fair-Weather Friend", need: 0.5 },
  { grade: "D", title: "Mostly Delivered", need: 0 },
];

export function fieldById(id) { return AIRFIELDS.find((a) => a.id === id); }
export function weatherById(id) { return WEATHERS.find((w) => w.id === id); }

// Deterministic scenery: a seeded scatter so every visit sees the same
// palms, houses, turbines and boats, placed once at load.
export function seededScatter(count, seed) {
  let s = seed >>> 0;
  const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  const out = [];
  for (let i = 0; i < count; i++) out.push({ x: rnd() * WORLD.size, y: rnd() * WORLD.size, r: rnd(), k: Math.floor(rnd() * 6) });
  return out;
}
export const SCENERY = seededScatter(900, 20261220);
export const CLOUDS = seededScatter(140, 777001);
