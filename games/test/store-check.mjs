// Checks Moonpeep under store conditions: (a) a stand-in window.Wavedash, whose init must be
// called exactly once; (b) localStorage that throws, as in a sandboxed iframe. Each case
// starts a game with a tap and must reach state "play" with no page errors.
// Usage: CHROME=<chrome-headless-shell> node store-check.mjs <path or URL to index.html>
import { chromium } from "playwright-core";
const [file] = process.argv.slice(2);
const url = /^https?:/.test(file) ? file : "file://" + file;
const browser = await chromium.launch({ executablePath: process.env.CHROME });
let bad = 0;
const cases = {
  "wavedash stand-in": () => { window.__wd = 0; window.Wavedash = { init() { window.__wd++; return true; } }; },
  "storage blocked": () => { Object.defineProperty(window, "localStorage", { get() { throw new DOMException("blocked", "SecurityError"); } }); },
  "plain browser": () => {},
};
for (const [name, init] of Object.entries(cases)) {
  const page = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage();
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  await page.addInitScript(init);
  await page.goto(url);
  await page.waitForTimeout(500);
  await page.mouse.click(195, 422);
  await page.waitForTimeout(400);
  const r = await page.evaluate(() => ({ state: window.__mp ? window.__mp().state : "no hook", wd: window.__wd }));
  const ok = errors.length === 0 && r.state === "play" && (name !== "wavedash stand-in" || r.wd === 1);
  if (!ok) bad++;
  console.log(ok ? "PASS" : "FAIL", name, JSON.stringify(r), errors.join(" | "));
}
await browser.close();
process.exit(bad ? 1 : 0);
