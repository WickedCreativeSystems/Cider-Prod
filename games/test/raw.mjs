// One run of Moonpeep for docent's clip queue: title screen, the tap that starts it, the playtest bot
// playing, the death and the game-over screen. Portrait, 360x640 at DPR 3 = 1080x1920, 30 fps on a fixed
// clock (requestAnimationFrame and performance.now replaced, each frame stepped by hand and screenshotted),
// so no frame is dropped, repeated or sped up. Live page, no stand-in for the Android app.
// A take is kept only if the run dies between MIN and MAX seconds of play; otherwise it prints "discard".
// The bot rarely loses inside 80 s, so SEED=<n> replaces the page's Math.random with a seeded generator
// (mulberry32): the planets are still ones the game's own code lays out, but the run can be found ahead.
// SCAN=<from>-<to> plays those seeds with no screenshots and prints the play seconds of each death.
// Usage: CHROME=<chrome-headless-shell> OUT=<dir> [SEED=n] [MIN=25] [MAX=80] node raw.mjs [URL]
import { chromium } from "playwright-core";
import fs from "node:fs";
const url = process.argv[2] || "https://games.bananafest-destiny.com/moonpeep/";
const OUT = process.env.OUT, FPS = 30, MIN = +(process.env.MIN || 25), MAX = +(process.env.MAX || 80);
const TITLE = 45, TAIL = 105; // 1.5 s of title before the tap, 3.5 s after the death
fs.rmSync(`${OUT}/frames`, { recursive: true, force: true });
fs.mkdirSync(`${OUT}/frames`, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROME });
const vp = { width: 360, height: 640 };
const page = await (await browser.newContext({ viewport: vp, deviceScaleFactor: 3, hasTouch: false })).newPage();
const errors = [], requests = [];
page.on("pageerror", e => errors.push(e.message));
page.on("request", r => requests.push(r.url()));
const seedRandom = seed => { let a = seed >>> 0; Math.random = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a;
  t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
if (process.env.SCAN) {
  const [a, b] = process.env.SCAN.split("-").map(Number);
  for (let seed = a; seed <= b; seed++) {
    const pg = await browser.newPage({ viewport: vp });
    await pg.addInitScript(seedRandom, seed);
    await pg.addInitScript(fps => { let t = 1000, q = []; performance.now = () => t; window.requestAnimationFrame = cb => { q.push(cb); return q.length; };
      window.__step = n => { let s; for (let i = 0; i < n; i++) { t += 1000 / fps; const run = q; q = []; run.forEach(cb => cb(t)); s = window.__mp(); if (s.state === "dead") return [i + 1, s]; } return [n, s]; }; }, FPS);
    await pg.goto(url); await pg.evaluate(() => window.__step(45));
    await pg.mouse.click(vp.width / 2, vp.height / 2);
    await pg.addScriptTag({ path: new URL("./bot.js", import.meta.url).pathname });
    const [n, st] = await pg.evaluate(m => window.__step(m), MAX * FPS);
    console.log(JSON.stringify({ seed, dead: st.state === "dead", playSecs: n / FPS, why: st.deathWhy, score: st.score }));
    await pg.close();
  }
  await browser.close(); process.exit(0);
}
if (process.env.SEED) await page.addInitScript(seedRandom, +process.env.SEED);
await page.addInitScript(fps => {
  let t = 1000, q = [];
  performance.now = () => t;
  window.requestAnimationFrame = cb => { q.push(cb); return q.length; };
  window.__step = () => { t += 1000 / fps; const run = q; q = []; run.forEach(cb => cb(t)); };
}, FPS);
await page.goto(url);
await page.waitForTimeout(800);
let f = 0;
const shot = async () => page.screenshot({ path: `${OUT}/frames/${String(f++).padStart(5, "0")}.png` });
const step = async () => page.evaluate(() => { window.__step(); return window.__mp(); });
for (let i = 0; i < TITLE; i++) { await step(); await shot(); }
const tapFrame = f;
await page.mouse.click(vp.width / 2, vp.height / 2);
await page.addScriptTag({ path: new URL("./bot.js", import.meta.url).pathname });
let s, deathFrame = null, maxScore = 0;
for (let i = 0; i < MAX * FPS; i++) {
  s = await step(); await shot();
  maxScore = Math.max(maxScore, s.score);
  if (s.state === "dead") { deathFrame = f - 1; break; }
}
if (deathFrame !== null) for (let i = 0; i < TAIL; i++) { await step(); await page.waitForTimeout(20); await shot(); }
const playSecs = deathFrame === null ? null : (deathFrame - tapFrame) / FPS;
const keep = playSecs !== null && playSecs >= MIN;
const info = { url, seed: process.env.SEED ? +process.env.SEED : null, keep, frames: f, seconds: f / FPS, tapAt: tapFrame / FPS, deathAt: deathFrame === null ? null : deathFrame / FPS,
  playSecs, deathWhy: s && s.deathWhy, score: s && s.score, maxScore, presses: await page.evaluate(() => window.__bot.presses),
  errors, requests: [...new Set(requests)] };
fs.writeFileSync(`${OUT}/take.json`, JSON.stringify(info, null, 1));
console.log(keep ? "keep" : "discard", JSON.stringify(info));
await browser.close();
