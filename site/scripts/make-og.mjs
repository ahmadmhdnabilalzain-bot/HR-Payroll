// Makes public/og.png (1200 x 630): the MubinFlow wordmark, unchanged,
// on ink. Run when the brand files change: node scripts/make-og.mjs
import { readFileSync } from "node:fs";
import { chromium } from "@playwright/test";

const svg = readFileSync(
  new URL("../src/assets/mubinflow-wordmark-paper.svg", import.meta.url),
  "utf8",
);
const html = `<!doctype html><meta charset="utf-8"><style>
html,body{margin:0;height:100%;background:#10151c}
body{display:grid;place-items:center}
svg{width:640px;height:auto}
</style>${svg}`;
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.setContent(html);
await page.screenshot({ path: new URL("../public/og.png", import.meta.url).pathname });
await browser.close();
console.log("wrote public/og.png");
