// Daily puzzle generation shared with the site (index.html TESTS gen/vary, copied verbatim; test/puzzle-sync.js checks they match).
// The server builds secure daily puzzles from a secret seed with these, and scores the raw answers.
export const W = 800;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function hash(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
export function rng(seed) { let a = hash(String(seed)); const f = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  return { next: f, range: (a, b) => a + (b - a) * f(), int: (a, b) => Math.floor(a + (b - a + 1) * f()), pick: arr => arr[Math.floor(f() * arr.length)], bool: () => f() < .5 }; }
export const TESTS = [
{ id: "anor", keys: ["classic", "suzuvchi", "aralash"],
  gen(r) { const n = r.int(30, 80); const seeds = []; let guard = 0; while (seeds.length < n && guard++ < 20000) { const a = r.range(0, Math.PI * 2), d = Math.sqrt(r.next()) * 168; const x = 400 + Math.cos(a) * d, y = 250 + Math.sin(a) * d; if (seeds.every(s => (s.x - x) ** 2 + (s.y - y) ** 2 > 22 * 22)) seeds.push({ x, y, rot: r.range(0, Math.PI) }); } return { n: seeds.length, seeds }; },
  vary(r, p) { if (p.v === "suzuvchi") p.seeds.forEach(s => { s.ax = r.range(5, 11); s.ay = r.range(5, 11); s.w = r.range(1.6, 3.2); s.ph = r.range(0, 6.3); });
    if (p.v === "aralash") { const k = Math.round(p.seeds.length * r.range(.28, .42)); const idx = p.seeds.map((_, i) => i); for (let i = 0; i < k; i++) { const j = i + Math.floor(r.next() * (idx.length - i)); [idx[i], idx[j]] = [idx[j], idx[i]]; p.seeds[idx[i]].decoy = true; } p.n = p.seeds.length - k; } return p; },
},
{ id: "chillak", keys: ["classic", "devor", "teskari"],
  gen(r) { const G = 900, x0 = r.range(60, 150), land = r.range(470, 760), vy = r.range(470, 600), T = 2 * vy / G; return { G, x0, land, vy, vx: (land - x0) / T, T, spin: r.range(6, 11) * (r.bool() ? 1 : -1) }; },
  vary(r, p) { if (p.v === "teskari") { p.x0 = W - p.x0; p.vx = -p.vx; p.land = W - p.land; }
    if (p.v === "devor") { p.wall = r.range(600, 690); const raw = p.wall + r.range(70, 260); p.vx = (raw - p.x0) / p.T; p.land = 2 * p.wall - raw; } return p; },
},
{ id: "minora", keys: ["classic", "supa", "kontur"],
  gen(r) { const h = r.range(150, 390); let start; do { start = r.range(130, 400); } while (Math.abs(start - h) < 70); return { h, start }; },
  vary(r, p) { if (p.v === "supa") p.base = Math.min(r.range(55, 115), 425 - p.h); return p; },
},
{ id: "ketmon", keys: ["classic", "qiya", "kozgu"],
  gen(r) { return { a: r.int(18, 162) }; },
  vary(r, p) { p.tilt = p.v === "qiya" ? r.range(15, 40) * (r.bool() ? 1 : -1) : 0; const d = r.range(45, 80); p.start = clamp(p.a + (p.a < 90 ? d : -d), 8, 172); return p; },
},
{ id: "non", keys: ["classic", "burilgan", "qoldir"],
  gen(r) { const fr = [[1, 3], [2, 3], [3, 8], [5, 8], [1, 6], [5, 6], [2, 5], [3, 5], [1, 5], [4, 5], [5, 12], [7, 12], [3, 10], [7, 10]]; if (r.next() < .4) { let pct; do { pct = r.int(12, 88); } while (pct % 25 === 0); return { f: pct / 100, label: `${pct}%` }; } const [a, b] = r.pick(fr); return { f: a / b, label: `${a}/${b}` }; },
  vary(r, p) { if (p.v === "burilgan") p.a0 = r.pick([.6, .9, 1.3, 2.2, 2.6, 3.1, 3.6, 4.1, 4.6, 5.3]); return p; },
},
];
export const SIGMA = [.2, 75, .1, 15, .07]; // must match TESTS[i].sigma in index.html
export const VARIANTS_FROM = "2026-11-20", NEW_TEST = { ketmon: "2026-11-21" };
function withVariant(t, p, seed, forced) { const r = rng(seed); p.v = forced || r.pick(t.keys); return t.vary ? t.vary(r, p) : p; }
// tag = the date (public puzzles, as on the site) or a secret per-day key (secure puzzles); date drives the calendar rules
export function dayParams(tag, date) { const R = rng("sezgir-" + tag); const params = TESTS.map(t => t.gen(R)); if (date < VARIANTS_FROM) return params.map(p => (p.v = "classic", p));
  const D = rng("usul-" + tag), order = TESTS.map((_, i) => i); for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(D.next() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  const twisted = new Set(order.slice(0, D.next() < .5 ? 3 : 4));
  return params.map((p, i) => { const t = TESTS[i], seed = `usul-${tag}-${t.id}`; if (!twisted.has(i) || NEW_TEST[t.id] === date) return withVariant(t, p, seed, "classic"); const keys = t.keys.filter(k => k !== "classic"); return withVariant(t, p, seed, keys[Math.floor(rng(seed + "-k").next() * keys.length)]); }); }
export const scoreOf = (err, sigma) => Math.round(100 * Math.pow(0.5, (err / sigma) ** 2));
// the error of a raw answer, the same way each test's run() computes r.err on the site; null = not a valid answer
export function errOf(i, p, a) { a = Number(a); if (!Number.isFinite(a)) return null;
  if (i === 0) return Number.isInteger(a) && a >= 0 && a <= 10000 ? Math.abs(a - p.n) / p.n : null;
  if (i === 1) return a >= 0 && a <= W ? Math.abs(a - p.land) : null;
  if (i === 2) return a > 0 && a <= 1000 ? Math.abs(a - p.h) / p.h : null;
  if (i === 3) return a >= 0 && a <= 180 ? Math.abs(a - p.a) : null;
  if (i === 4) return a >= 0 && a <= 1 ? Math.abs((p.v === "qoldir" ? 1 - a : a) - p.f) : null;
  return null; }
