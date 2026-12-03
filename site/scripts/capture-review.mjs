// Writes the review captures to docs/review/. Run `pnpm build` first.
// Usage: node scripts/capture-review.mjs [--quick]
import { spawn } from "node:child_process";
import { mkdirSync } from "node:fs";
import { chromium } from "@playwright/test";

const PORT = 4399;
const base = `http://127.0.0.1:${PORT}`;
const out = new URL("../docs/review/", import.meta.url).pathname;
mkdirSync(out, { recursive: true });
const quick = process.argv.includes("--quick");
const widths = quick ? [375, 1440] : [375, 768, 1280, 1440];
const heights = { 375: 812, 768: 1024, 1280: 720, 1440: 900 };
const pages = [
  ["en", "/"],
  ["ar", "/ar/"],
];

const server = spawn("node", ["scripts/serve-dist.mjs", String(PORT)], {
  stdio: "ignore",
});
const stop = () => server.kill();
process.on("exit", stop);

for (let i = 0; i < 60; i += 1) {
  try {
    if ((await fetch(base)).ok) break;
  } catch {
    await new Promise((r) => setTimeout(r, 250));
  }
}

const browser = await chromium.launch();
for (const width of widths) {
  const context = await browser.newContext({
    viewport: { width, height: heights[width] },
    deviceScaleFactor: 1,
  });
  const page = await context.newPage();
  for (const [lang, path] of pages) {
    await page.goto(base + path, { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: `${out}home-${lang}-${width}.png`, fullPage: true });
    await page.screenshot({ path: `${out}home-${lang}-${width}-fold.png` });
    console.log(`home-${lang}-${width}`);
  }
  await context.close();
}
await browser.close();
stop();
