// Render build/features.html to an A4 PDF with Chromium, with a footer on every page.
// Usage: node render.mjs <in.html> <out.pdf>
import { createRequire } from "node:module";
const require = createRequire("/opt/node-tools/node_modules/");
const { chromium } = require("playwright");
const [inFile, outFile] = process.argv.slice(2);
const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto("file://" + inFile, { waitUntil: "load" });
await page.evaluate(() => document.fonts.ready);
const footer = `<div style="width:100%;box-sizing:border-box;padding:0 14mm;font-family:Inter,Helvetica,Arial,sans-serif;font-size:7pt;color:#66635a;display:flex;justify-content:space-between;-webkit-print-color-adjust:exact">
<span><b style="color:#15140f;font-weight:600">MubinFlow</b> &nbsp;Features</span>
<span>Page <span class="pageNumber"></span> of <span class="totalPages"></span></span></div>`;
await page.pdf({
  path: outFile,
  preferCSSPageSize: true,
  printBackground: true,
  displayHeaderFooter: true,
  headerTemplate: "<span></span>",
  footerTemplate: footer,
  tagged: true,
  outline: true,
});
await browser.close();
