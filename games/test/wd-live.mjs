// Opens a game's public Wavedash page, waits, screenshots, and lists frames and page errors.
// Usage: CHROME=<chrome-headless-shell> OUT=<dir> node wd-live.mjs <url>
import { chromium } from "playwright-core";
const [url] = process.argv.slice(2), OUT = process.env.OUT;
const browser = await chromium.launch({ executablePath: process.env.CHROME });
const page = await (await browser.newContext({ viewport: { width: 1280, height: 800 } })).newPage();
const errors = []; page.on("pageerror", e => errors.push(e.message));
await page.goto(url, { waitUntil: "domcontentloaded" });
await page.waitForTimeout(8000);
await page.screenshot({ path: `${OUT}/wd-page.png` });
for (const b of await page.getByRole("button").all()) { const t = (await b.innerText().catch(() => "")).trim(); if (/play/i.test(t)) { console.log("clicking", t); await b.click().catch(e => console.log("click failed", e.message)); break; } }
await page.waitForTimeout(10000);
await page.screenshot({ path: `${OUT}/wd-play.png` });
console.log("frames:", page.frames().map(f => f.url().slice(0, 100)).join("\n  "));
console.log(errors.length ? "page errors: " + errors.join(" | ") : "no page errors");
await browser.close();
