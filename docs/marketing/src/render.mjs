// Render build/guide.html to a PDF with Chromium (A4, backgrounds, tagged, outline).
// Usage: node render.mjs <in.html> <out.pdf>
import { createRequire } from "node:module";
const require = createRequire("/opt/node-tools/node_modules/");
const { chromium } = require("playwright");
const [inFile, outFile] = process.argv.slice(2);
const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto("file://" + inFile, { waitUntil: "load" });
await page.evaluate(() => document.fonts.ready);
await page.pdf({
  path: outFile,
  preferCSSPageSize: true,
  printBackground: true,
  tagged: true,
  outline: true,
});
await browser.close();
