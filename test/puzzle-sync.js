// node test/puzzle-sync.js : the worker's copy of the daily puzzle code must give the same puzzles as index.html
const { chromium } = require("playwright"); const path = require("path"); const fs = require("fs"); const os = require("os");
(async () => {
  const P = await import(path.resolve(__dirname, "../worker/src/puzzle.js"));
  let html = fs.readFileSync(path.resolve(__dirname, "../index.html"), "utf8"); const i = html.lastIndexOf("})();"); html = html.slice(0, i) + "Object.assign(window,{dailyParams,TESTS});" + html.slice(i);
  const f = path.join(os.tmpdir(), "sezgir-sync.html"); fs.writeFileSync(f, html);
  const b = await chromium.launch(), pg = await b.newPage(); await pg.route(/workers\.dev|cloudflareinsights/, r => r.abort()); await pg.goto("file://" + f); await pg.waitForFunction(() => typeof dailyParams === "function");
  const days = []; for (let d = new Date("2026-11-12"); d <= new Date("2027-03-01"); d.setUTCDate(d.getUTCDate() + 1)) days.push(d.toISOString().slice(0, 10));
  const site = await pg.evaluate(ds => ({ p: ds.map(d => JSON.stringify(dailyParams(d))), s: TESTS.map(t => t.sigma) }), days);
  // Math.sin/cos may differ in the last digit between JS engines, so numbers are compared with a tiny tolerance
  const same = (a, b) => typeof a === "number" && typeof b === "number" ? Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a)) : a && b && typeof a === "object" ? Object.keys(a).length === Object.keys(b).length && Object.keys(a).every(k => same(a[k], b[k])) : a === b;
  let bad = days.filter((d, k) => !same(P.dayParams(d, d), JSON.parse(site.p[k])));
  console.log(bad.length ? "MISMATCH " + bad.slice(0, 5) : `ok: ${days.length} days match`, JSON.stringify(site.s) === JSON.stringify(P.SIGMA) ? "sigma ok" : "SIGMA MISMATCH " + site.s);
  await b.close(); process.exit(bad.length ? 1 : 0);
})();
