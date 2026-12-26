// Checks a Moonpeep copy the way GamePix hosts it: in a cross-origin iframe on another page.
//   CHROME=<chrome-headless-shell> OUT=<dir> node gamepix-check.mjs <path to index.html>
// The live-site copy should FAIL "keeps running after a click outside" (it pauses on blur); the GamePix copy should pass.
import { chromium } from "playwright-core";
import fs from "node:fs"; import http from "node:http";
const file = process.argv[2], OUT = process.env.OUT; fs.mkdirSync(OUT, { recursive: true });
const game = http.createServer((q, r) => { r.setHeader("content-type", "text/html"); r.end(q.url === "/" ? fs.readFileSync(file) : ""); }).listen(0);
const gp = game.address().port;
const host = http.createServer((q, r) => { const u = new URL(q.url, "http://x"); r.setHeader("content-type", "text/html");
  r.end(`<body style="margin:0;background:#888"><iframe id=f src="http://127.0.0.1:${gp}/" width=${u.searchParams.get("w")} height=${u.searchParams.get("h")} style="border:0;display:block"></iframe><p id=out>outside</p></body>`); }).listen(0);
const hp = host.address().port;
const browser = await chromium.launch({ executablePath: process.env.CHROME });
let bad = 0; const ok = (n, v, x = "") => { if (!v) bad++; console.log(v ? "ok  " : "FAIL", n, x); };
const outside = [];
for (const [name, w, h, touch] of [["640x480", 640, 480, false], ["portrait", 360, 640, true], ["landscape", 740, 360, true]]) {
  const ctx = await browser.newContext({ viewport: { width: w + 40, height: h + 60 }, hasTouch: touch });
  const page = await ctx.newPage();
  page.on("pageerror", e => ok(`${name} page error`, false, e.message));
  page.on("console", m => { if (m.type() === "error") ok(`${name} console`, false, m.text()); });
  page.on("request", r => { const u = r.url(); if (!u.startsWith("http://127.0.0.1") && !u.startsWith("http://localhost")) outside.push(u); });
  await page.goto(`http://localhost:${hp}/?w=${w}&h=${h}`);
  const f = page.frames().find(x => x !== page.mainFrame()); await page.waitForTimeout(500);
  const st = () => f.evaluate(() => ({ state, time, on: player.on ? player.on.i : null, score }));
  await page.screenshot({ path: `${OUT}/${name}-title.png` });
  const tap = () => touch ? page.touchscreen.tap(w / 2, h / 2) : page.mouse.click(w / 2, h / 2);
  await tap(); await page.waitForTimeout(200); ok(`${name} starts on ${touch ? "tap" : "click"}`, (await st()).state === "play");
  await page.screenshot({ path: `${OUT}/${name}-play.png` });
  if (!touch) { await page.keyboard.press("Space"); await page.waitForTimeout(60); ok(`${name} space leaps`, (await st()).on === null); }
  ok(`${name} canvas fills the frame`, await f.evaluate(() => { const b = document.getElementById("c").getBoundingClientRect(); return b.width === innerWidth && b.height === innerHeight; }));
  ok(`${name} mute button works`, await f.evaluate(() => { const m = muted; muteBtn.dispatchEvent(new PointerEvent("pointerdown")); const c = muted !== m; muteBtn.dispatchEvent(new PointerEvent("pointerdown")); return c; }));
  await page.mouse.click(10, h + 30); const a = await st(); await page.waitForTimeout(500); const b = await st();
  ok(`${name} keeps running after a click outside`, b.time - a.time > 0.2, `${(b.time - a.time).toFixed(2)}s`);
  await f.evaluate(() => { Object.defineProperty(document, "hidden", { value: true, configurable: true }); document.dispatchEvent(new Event("visibilitychange")); });
  const c = await st(); await page.waitForTimeout(500); const d = await st();
  ok(`${name} pauses when the page is hidden`, d.time === c.time, await f.evaluate(() => ac ? "audio " + ac.state : "no audio yet"));
  await f.evaluate(() => { delete document.hidden; document.dispatchEvent(new Event("visibilitychange")); });
  await page.waitForTimeout(400); ok(`${name} resumes`, (await st()).time > d.time);
  // play on with the bot for 20 s
  await f.addScriptTag({ path: new URL("./bot.js", import.meta.url).pathname });
  let max = 0; for (let i = 0; i < 40; i++) { await page.waitForTimeout(500); const s = await st(); max = Math.max(max, s.score); if (s.state === "dead") { await page.waitForTimeout(400); await tap(); } }
  ok(`${name} bot scores`, max >= 3, `best ${max}`);
  await page.screenshot({ path: `${OUT}/${name}-bot.png` }); await ctx.close();
}
ok("no request leaves the game", outside.length === 0, outside.join(" "));
await browser.close(); game.close(); host.close(); process.exit(bad ? 1 : 0);
