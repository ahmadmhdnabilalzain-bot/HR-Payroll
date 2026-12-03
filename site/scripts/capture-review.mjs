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
  ["home-en", "/"],
  ["home-ar", "/ar/"],
  ["privacy-en", "/privacy/"],
  ["privacy-ar", "/ar/privacy/"],
  ["terms-en", "/terms/"],
  ["terms-ar", "/ar/terms/"],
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
  for (const [name, path] of pages) {
    if (!name.startsWith("home") && ![375, 1440].includes(width)) continue;
    await page.goto(base + path, { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    // Lazy images load only near the viewport: walk the page once.
    await page.evaluate(async () => {
      for (let y = 0; y < document.body.scrollHeight; y += 600) {
        window.scrollTo(0, y);
        await new Promise((r) => setTimeout(r, 60));
      }
      window.scrollTo(0, 0);
    });
    await page.waitForLoadState("networkidle");
    await page.screenshot({ path: `${out}${name}-${width}.png`, fullPage: true });
    await page.screenshot({ path: `${out}${name}-${width}-fold.png` });
    if (name.startsWith("home") && [375, 1440].includes(width)) {
      // One module panel that carries both a real screen and worked output.
      await page.locator('label[for="m-payroll"]').click();
      const panel = page.locator("#module-payroll");
      await panel.scrollIntoViewIfNeeded();
      await page.waitForLoadState("networkidle");
      await page.waitForTimeout(300);
      await panel.screenshot({ path: `${out}${name}-${width}-panel-payroll.png` });
      await page.locator("#faq").screenshot({ path: `${out}${name}-${width}-faq.png` });
      await page.locator("#fit").screenshot({ path: `${out}${name}-${width}-fit.png` });
      const form = page.locator("#contact");
      await form.scrollIntoViewIfNeeded();
      await form.screenshot({ path: `${out}${name}-${width}-form.png` });
      await page.locator("form[data-contact] button[type=submit]").click();
      await page.waitForTimeout(200);
      await form.screenshot({ path: `${out}${name}-${width}-form-errors.png` });
    }
    console.log(`${name}-${width}`);
  }
  await context.close();
}
await browser.close();
stop();
