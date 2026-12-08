// Plays Moonpeep in headless Chrome (a file path or an https URL): screenshots, then a simple bot that leaps only
// when the aim ray hits the next planet clear of spikes. Usage:
//   CHROME=<chrome-headless-shell> OUT=<dir> node play.mjs <path to index.html> [seconds]
import { chromium } from "playwright-core";
import fs from "node:fs";
const [file, secs = "40"] = process.argv.slice(2);
const OUT = process.env.OUT; fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROME, args: ["--autoplay-policy=no-user-gesture-required"] });
const errors = [];
for (const [name, vp, touch] of [["phone", { width: 390, height: 844 }, true], ["desktop", { width: 1280, height: 800 }, false]]) {
  const ctx = await browser.newContext({ viewport: vp, hasTouch: touch, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  page.on("pageerror", e => errors.push(`${name}: ${e.message}`));
  page.on("console", m => { if (m.type() === "error") errors.push(`${name} console: ${m.text()}`); });
  await page.goto(/^https?:/.test(file) ? file : "file://" + file);
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${OUT}/${name}-title.png` });
  await page.mouse.click(vp.width / 2, vp.height / 2);
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${OUT}/${name}-start.png` });
  // the bot: decide inside the page every frame
  await page.evaluate(() => {
    window.__bot = { presses: 0, lands: [] };
    function tick() {
      if (state === "play" && player.on) {
        const p = player.on, a = p.rot + player.ang, dx = Math.cos(a), dy = Math.sin(a);
        const t = planets.find(q => q.i === p.i + 1);
        if (t) {
          // ray from player against target circle, using its position a little ahead for drifting planets
          const fx = player.x - t.x, fy = player.y - t.y, b = fx * dx + fy * dy, c = fx * fx + fy * fy - (t.R + 9) ** 2, disc = b * b - c;
          if (disc > 0 && -b - Math.sqrt(disc) > 0) {
            const s = -b - Math.sqrt(disc), time = s / 520, hx = player.x + dx * s, hy = player.y + dy * s;
            const local = Math.atan2(hy - t.y, hx - t.x) - (t.rot + t.spin * time);
            const safe = t.spikes.every(sp => Math.abs(Math.atan2(Math.sin(local - sp.a), Math.cos(local - sp.a))) > sp.w / 2 + 0.35);
            if (safe && !t.drift) { press(); window.__bot.presses++; }
            else if (safe && t.drift && Math.abs(Math.cos(time * t.drift.sp)) > 0) { press(); window.__bot.presses++; }
          }
        }
      }
      requestAnimationFrame(tick);
    }
    tick();
  });
  const t0 = Date.now(); let shot = 0, deaths = 0, maxScore = 0, prevState = "play";
  while (Date.now() - t0 < +secs * 1000) {
    await page.waitForTimeout(250);
    const s = await page.evaluate(() => window.__mp());
    maxScore = Math.max(maxScore, s.score); if (s.state==="dead" && prevState!=="dead") console.log(name, "died:", s.deathWhy, "score", s.score);
    if (s.state === "dead" && prevState !== "dead") {
      deaths++;
      if (deaths <= 2) await page.screenshot({ path: `${OUT}/${name}-dead${deaths}.png` });
    }
    if (s.state === "dead") { await page.waitForTimeout(700); await page.mouse.click(vp.width / 2, vp.height / 2); }
    if (Date.now() - t0 > (shot + 1) * 10000 && shot < 3) { shot++; await page.screenshot({ path: `${OUT}/${name}-play${shot}.png` }); }
    prevState = s.state;
  }
  const fin = await page.evaluate(() => ({ ...window.__mp(), presses: window.__bot.presses }));
  console.log(name, JSON.stringify({ deaths, maxScore, ...fin }));
  await ctx.close();
}
await browser.close();
console.log(errors.length ? "ERRORS:\n" + errors.join("\n") : "no page errors");
