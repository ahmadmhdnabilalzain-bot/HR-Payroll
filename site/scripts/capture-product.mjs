// Captures real screens of the repository's own web demo (apps/web) for
// the website. Nothing is drawn or retouched: each image is the demo as
// it renders with its own fictional sample data ("Zarqan Demo Bank"),
// signed in as the demo's HR seat, resized and encoded only.
//
// Before running, from the repository root:
//   pnpm --filter @payroll/web build
//   (cd apps/web && npx vite preview --port 4173 --strictPort)
// Then: node scripts/capture-product.mjs
//
// Only modules the inventory (docs/MODULES.md) marks as built get a
// screen. The list below is the single source; src/lib/screens.ts reads
// the manifest this script writes.
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import sharp from "sharp";

const ORIGIN = process.env.DEMO_ORIGIN ?? "http://localhost:4173";
const here = dirname(fileURLToPath(import.meta.url));
const outDir = join(here, "..", "public", "product");
const VIEW = { width: 1280, height: 800 };
const WIDTHS = [1280, 2000];

/** id: the website's module id ("home" is the first screen). */
export const SCREENS = [
  { id: "home", route: "home" },
  { id: "people", route: "people" },
  { id: "documents", route: "people/papers/expiring" },
  { id: "leave", route: "time-off" },
  { id: "hiring", route: "people/recruiting" },
  { id: "performance", route: "okr" },
  { id: "payroll", route: "pay-run/review" },
  { id: "books", route: "ledger" },
  { id: "sales", route: "crm/opportunities" },
  { id: "requests", route: "home/tasks" },
  { id: "access", route: "reports/audit" },
];

const only = process.argv.slice(2);
mkdirSync(outDir, { recursive: true });
const browser = await chromium.launch();
const manifest = {};
for (const lang of ["en", "ar"]) {
  const context = await browser.newContext({
    viewport: VIEW,
    deviceScaleFactor: 2,
    reducedMotion: "reduce",
    storageState: {
      cookies: [],
      origins: [
        {
          origin: ORIGIN,
          localStorage: [
            { name: "opening", value: "seen" },
            { name: "signedIn", value: "hr" },
            { name: "prefs", value: JSON.stringify({ lang, theme: "light" }) },
          ],
        },
      ],
    },
  });
  const page = await context.newPage();
  for (const s of SCREENS) {
    if (only.length > 0 && !only.includes(s.id)) continue;
    await page.goto(`${ORIGIN}/#/${s.route}`);
    await page.reload();
    await page.waitForLoadState("networkidle");
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(900);
    const title = (await page.locator("h1").first().textContent())?.trim() ?? "";
    const png = await page.screenshot({ type: "png" });
    for (const w of WIDTHS) {
      await sharp(png)
        .resize({ width: w })
        .avif({ quality: 55, effort: 3 })
        .toFile(join(outDir, `${s.id}-${lang}-${w}.avif`));
    }
    await sharp(png)
      .resize({ width: 1280 })
      .webp({ quality: 78 })
      .toFile(join(outDir, `${s.id}-${lang}-1280.webp`));
    manifest[s.id] ??= { route: `#/${s.route}`, title: {} };
    manifest[s.id].title[lang] = title;
    console.log(lang, s.id, title);
  }
  await context.close();
}
await browser.close();
if (only.length === 0) {
  writeFileSync(
    join(here, "..", "src", "data", "screens.json"),
    JSON.stringify({ width: VIEW.width, height: VIEW.height, widths: WIDTHS, screens: manifest }, null, 2) + "\n",
  );
}
