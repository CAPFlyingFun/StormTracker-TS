// Full-stack smoke test against a RUNNING server (default http://127.0.0.1:5000).
// Uses live upstream services (NWS, RainViewer, IEM NEXRAD, Nominatim, Open-Meteo)
// and reports exactly what each returned. Nothing here mocks weather data: an
// empty result is only reported as such when the upstream request succeeded.
//
//   node scripts/smoke-fullstack.mjs            (needs `playwright` + chromium)
//
// Writes smoke-out/results.json and screenshots. Exits non-zero only when the
// app itself is unreachable; upstream outages are recorded, not hidden.
import fs from "node:fs";
import { chromium } from "playwright";

const BASE = process.env.SMOKE_BASE || "http://127.0.0.1:5000";
const OUT = "smoke-out";
fs.mkdirSync(OUT, { recursive: true });
const R = { base: BASE, startedUtc: new Date().toISOString() };
const UA = { "User-Agent": "StormTracker smoke test (github actions)" };

async function api(method, path, body) {
  const t0 = Date.now();
  try {
    const r = await fetch(BASE + path, {
      method,
      headers: body ? { "content-type": "application/json" } : {},
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(180_000),
    });
    const text = await r.text();
    let json = null;
    try { json = JSON.parse(text); } catch {}
    return { status: r.status, ms: Date.now() - t0, json, text: json ? undefined : text.slice(0, 200) };
  } catch (e) {
    return { status: 0, error: e.message, ms: Date.now() - t0 };
  }
}

// ---- 1. app reachable --------------------------------------------------------
const root = await api("GET", "/");
R.root = { status: root.status };
if (root.status !== 200) {
  console.log("APP NOT REACHABLE", root);
  fs.writeFileSync(`${OUT}/results.json`, JSON.stringify(R, null, 2));
  process.exit(1);
}
R.unknownApi = await api("GET", "/api/definitely-not-a-route");

// ---- 2. find somewhere it is raining right now (for a meaningful storm test)
const cities = [
  ["Pensacola, FL", 30.4213, -87.2169], ["Mobile, AL", 30.6954, -88.0399], ["New Orleans, LA", 29.9511, -90.0715],
  ["Houston, TX", 29.7604, -95.3698], ["Dallas, TX", 32.7767, -96.797], ["Oklahoma City, OK", 35.4676, -97.5164],
  ["Little Rock, AR", 34.7465, -92.2896], ["Jackson, MS", 32.2988, -90.1848], ["Birmingham, AL", 33.5186, -86.8104],
  ["Atlanta, GA", 33.749, -84.388], ["Tallahassee, FL", 30.4383, -84.2807], ["Tampa, FL", 27.9506, -82.4572],
  ["Miami, FL", 25.7617, -80.1918], ["Charleston, SC", 32.7765, -79.9311], ["Raleigh, NC", 35.7796, -78.6382],
  ["Nashville, TN", 36.1627, -86.7816], ["Memphis, TN", 35.1495, -90.049], ["St. Louis, MO", 38.627, -90.1994],
  ["Kansas City, MO", 39.0997, -94.5786], ["Chicago, IL", 41.8781, -87.6298], ["Detroit, MI", 42.3314, -83.0458],
  ["Cleveland, OH", 41.4993, -81.6944], ["Pittsburgh, PA", 40.4406, -79.9959], ["Washington, DC", 38.9072, -77.0369],
  ["New York, NY", 40.7128, -74.006], ["Boston, MA", 42.3601, -71.0589], ["Minneapolis, MN", 44.9778, -93.265],
  ["Denver, CO", 39.7392, -104.9903], ["Phoenix, AZ", 33.4484, -112.074], ["Los Angeles, CA", 34.0522, -118.2437],
  ["San Francisco, CA", 37.7749, -122.4194], ["Seattle, WA", 47.6062, -122.3321], ["Portland, OR", 45.5152, -122.6784],
  ["Salt Lake City, UT", 40.7608, -111.891], ["Albuquerque, NM", 35.0844, -106.6504], ["Omaha, NE", 41.2565, -95.9345],
];
let rainy = null;
try {
  const q = `latitude=${cities.map(c => c[1]).join(",")}&longitude=${cities.map(c => c[2]).join(",")}&current=precipitation`;
  const r = await fetch(`https://api.open-meteo.com/v1/forecast?${q}`, { signal: AbortSignal.timeout(20000) });
  const arr = await r.json();
  const rows = (Array.isArray(arr) ? arr : [arr]).map((x, i) => ({ name: cities[i][0], lat: cities[i][1], lon: cities[i][2], mm: x?.current?.precipitation ?? 0 }));
  rows.sort((a, b) => b.mm - a.mm);
  R.rainSearch = { status: r.status, top: rows.slice(0, 5) };
  if (rows[0] && rows[0].mm > 0) rainy = rows[0];
} catch (e) { R.rainSearch = { error: e.message }; }

// ---- 3. storm detection API -------------------------------------------------
const stormSummary = (res) => ({
  status: res.status, ms: res.ms, error: res.error || (res.json && !Array.isArray(res.json) ? res.json : undefined),
  count: Array.isArray(res.json) ? res.json.length : null,
  sample: Array.isArray(res.json) ? res.json.slice(0, 3).map(s => ({ dist: s.distance, bearing: s.bearing, dbz: s.intensity, movement: s.movement })) : undefined,
});
R.stormsPensacola = stormSummary(await api("POST", "/api/storms", { lat: 30.4213, lon: -87.2169, radius: 50 }));
if (rainy) R.stormsRainy = { place: rainy, ...stormSummary(await api("POST", "/api/storms", { lat: rainy.lat, lon: rainy.lon, radius: 50 })) };

// ---- 4. NWS alerts ------------------------------------------------------------
const alertSummary = (res) => ({ status: res.status, count: res.json?.alerts ? res.json.alerts.length : null, error: res.json?.error || res.error || null, events: (res.json?.alerts || []).slice(0, 5).map(a => a.type) });
R.nwsPensacola = alertSummary(await api("GET", "/api/nws-alerts?lat=30.4213&lon=-87.2169"));
try {
  const r = await fetch("https://api.weather.gov/alerts/active?status=actual&message_type=alert", { headers: UA, signal: AbortSignal.timeout(20000) });
  const j = await r.json();
  const f = (j.features || []).find(x => x.geometry && x.geometry.type === "Polygon");
  if (f) {
    const ring = f.geometry.coordinates[0];
    const lon = ring.reduce((s, p) => s + p[0], 0) / ring.length, lat = ring.reduce((s, p) => s + p[1], 0) / ring.length;
    R.nwsActivePoint = { event: f.properties.event, lat: +lat.toFixed(4), lon: +lon.toFixed(4),
      ...alertSummary(await api("GET", `/api/nws-alerts?lat=${lat.toFixed(4)}&lon=${lon.toFixed(4)}`)) };
  } else R.nwsActivePoint = { note: "no active polygon alert in the US right now", upstreamStatus: r.status };
} catch (e) { R.nwsActivePoint = { error: e.message }; }

// ---- 5. browser: location selection + persistence, radar images, storm list ---
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
const ctx = await browser.newContext({ viewport: { width: 430, height: 932 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
const page = await ctx.newPage();
const consoleErrors = [];
page.on("pageerror", e => consoleErrors.push(e.message));
const net = [];
page.on("response", async (res) => {
  const u = res.url();
  if (/tile\.py|nexrad\/tile|rainviewer\/tile|tilecache\.rainviewer/.test(u))
    net.push({ kind: /rainviewer/.test(u) ? "rainviewer" : "nexrad", status: res.status(), type: res.headers()["content-type"] || "", url: u.replace(BASE, "").slice(0, 120) });
});
const tally = (k) => { const a = net.filter(n => n.kind === k); return { requests: a.length, ok_png: a.filter(n => n.status === 200 && /image\/png/.test(n.type)).length, statuses: [...new Set(a.map(n => n.status))], example: a[0]?.url }; };

await page.goto(BASE + "/", { waitUntil: "load" });
await page.waitForTimeout(3000);
await page.screenshot({ path: `${OUT}/01-first-load.png` });
const input = page.locator('input[type="text"], input:not([type])').first();
await input.fill("Pensacola, FL");
await page.getByRole("button", { name: /search/i }).first().click();
await page.waitForFunction(() => !!localStorage.getItem("stormtracker-location"), null, { timeout: 30000 }).catch(() => {});
const saved = await page.evaluate(() => localStorage.getItem("stormtracker-location"));
R.locationSelected = { saved: saved ? JSON.parse(saved) : null };
await page.waitForTimeout(20000);                      // let radar tiles + sampling run
await page.screenshot({ path: `${OUT}/02-after-search.png` });
await page.reload({ waitUntil: "load" });
await page.waitForTimeout(5000);
const after = await page.evaluate(() => ({ ls: localStorage.getItem("stormtracker-location"), text: document.body.innerText.slice(0, 400) }));
R.locationPersisted = { same: after.ls === saved, headerMentions: saved ? after.text.includes(JSON.parse(saved).name?.split(",")[0] || "@@") || /30\.42/.test(after.text) : false };
await page.waitForTimeout(15000);
await page.screenshot({ path: `${OUT}/03-after-reload.png` });
R.radarNexrad = tally("nexrad");

// RainViewer source
const rvBtn = page.getByRole("button", { name: /switch to rainviewer/i }).first();
if (await rvBtn.count()) {
  await rvBtn.click().catch(() => {});
  await page.waitForTimeout(20000);
  await page.screenshot({ path: `${OUT}/04-rainviewer.png` });
}
R.radarRainViewer = tally("rainviewer");

// Storm list in the UI (Pensacola, then the rainy city if any)
async function stormsTab(label) {
  await page.getByRole("button", { name: /storms/i }).last().click().catch(() => {});
  await page.waitForTimeout(4000);
  await page.screenshot({ path: `${OUT}/05-storms-${label}.png` });
  return page.evaluate(() => {
    const t = document.body.innerText;
    const m = t.match(/Storm Cells \((\d+)\)/);
    const err = document.querySelector('[data-testid="storm-scan-error"]');
    const inc = document.querySelector('[data-testid="safety-check-incomplete"]');
    return { stormCells: m ? +m[1] : null, scanError: err ? err.innerText.replace(/\s+/g, " ") : null, safetyIncomplete: inc ? inc.innerText.replace(/\s+/g, " ") : null };
  });
}
R.uiStormsPensacola = await stormsTab("pensacola");
if (rainy && saved) {
  const loc = { ...JSON.parse(saved), lat: rainy.lat, lon: rainy.lon, name: rainy.name };
  await page.evaluate(l => localStorage.setItem("stormtracker-location", JSON.stringify(l)), loc);
  await page.reload({ waitUntil: "load" });
  await page.getByRole("button", { name: /radar/i }).last().click().catch(() => {});
  await page.waitForTimeout(25000);
  await page.screenshot({ path: `${OUT}/06-radar-rainy.png` });
  R.uiStormsRainy = { place: rainy.name, ...(await stormsTab("rainy")) };
}
R.browserErrors = consoleErrors.slice(0, 10);
await browser.close();

R.finishedUtc = new Date().toISOString();
fs.writeFileSync(`${OUT}/results.json`, JSON.stringify(R, null, 2));
console.log("SMOKE RESULTS\n" + JSON.stringify(R, null, 2));
