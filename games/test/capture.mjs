// Records Moonpeep for store pages on a fixed clock, so no frame is dropped: the page's
// requestAnimationFrame and performance.now are replaced, and each frame is stepped by hand
// and screenshotted. Writes cover.png (title screen) and frames/0000.png... for ffmpeg.
// HOST=1 puts a stand-in for the Android app's window.MoonpeepHost on the page, so the app-only
// Leaderboard and Privacy buttons show as they do in the Play build. On death it saves gameover.png.
// Usage: CHROME=<chrome-headless-shell> OUT=<dir> [DPR=3] [HOST=1] node capture.mjs <path or URL> [seconds] [width] [height]
import { chromium } from "playwright-core";
import fs from "node:fs";
const [file, secs = "12", w = "1920", h = "1080"] = process.argv.slice(2);
const url = /^https?:/.test(file) ? file : "file://" + file;
const OUT = process.env.OUT, FPS = 30;
fs.mkdirSync(`${OUT}/frames`, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROME });
const vp = { width: +w, height: +h };
const page = await (await browser.newContext({ viewport: vp, deviceScaleFactor: +(process.env.DPR || 1) })).newPage();
const errors = []; page.on("pageerror", e => errors.push(e.message));
if (process.env.HOST) await page.addInitScript(() => {
  window.MoonpeepHost = { hasLeaderboard: () => true, submitScore: () => {}, showLeaderboard: () => {}, openPrivacy: () => {} };
});
await page.addInitScript(fps => {
  let t = 1000, q = [];
  performance.now = () => t;
  window.requestAnimationFrame = cb => { q.push(cb); return q.length; };
  window.__step = () => { t += 1000 / fps; const run = q; q = []; run.forEach(cb => cb(t)); };
}, FPS);
await page.goto(url);
for (let i = 0; i < 20; i++) await page.evaluate(() => window.__step());
await page.waitForTimeout(400);
await page.addStyleTag({ content: "#mute { display: none !important; }" }); // no button on the cover
await page.screenshot({ path: `${OUT}/cover.png` });
await page.addStyleTag({ content: "#mute { display: block !important; }" });
await page.mouse.click(vp.width / 2, vp.height / 2);
await page.addScriptTag({ path: new URL("./bot.js", import.meta.url).pathname });
let deaths = 0, maxScore = 0;
for (let f = 0; f < +secs * FPS; f++) {
  const s = await page.evaluate(() => { window.__step(); return window.__mp(); });
  maxScore = Math.max(maxScore, s.score);
  if (s.state === "dead") {
    deaths++;
    for (let i = 0; i < 45; i++) await page.evaluate(() => window.__step());
    await page.waitForTimeout(400); // button visibility is set on a real 200 ms timer
    await page.screenshot({ path: `${OUT}/gameover.png` });
    break;
  }
  await page.screenshot({ path: `${OUT}/frames/${String(f).padStart(4, "0")}.png` });
}
console.log(JSON.stringify({ deaths, maxScore, frames: fs.readdirSync(`${OUT}/frames`).length }));
console.log(errors.length ? "ERRORS: " + errors.join(" | ") : "no page errors");
await browser.close();
