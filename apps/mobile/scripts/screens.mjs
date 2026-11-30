// Takes the three review screenshots of the web export at 390x844,
// device scale factor 2. Usage: node scripts/screens.mjs (after
// `pnpm --filter @payroll/mobile export:web`). Not part of `test`.
import { createServer } from "node:http";
import { readFileSync, existsSync, mkdirSync } from "node:fs";
import { extname, join } from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const root = new URL("../dist/", import.meta.url).pathname;
const out = new URL("../../../docs/mobile/screens/", import.meta.url)
  .pathname;
const TYPES = { ".html": "text/html", ".js": "text/javascript",
  ".json": "application/json", ".ttf": "font/ttf", ".png": "image/png",
  ".ico": "image/x-icon" };

function serve() {
  return createServer((req, res) => {
    const url = (req.url ?? "/").split("?")[0];
    let file = join(root, url === "/" ? "index.html" : url);
    if (!existsSync(file)) file = join(root, "index.html");
    res.setHeader("content-type", TYPES[extname(file)] ?? "text/plain");
    res.end(readFileSync(file));
  }).listen(0);
}

async function main() {
  mkdirSync(out, { recursive: true });
  const server = serve();
  const base = `http://localhost:${server.address().port}/`;
  const browser = await chromium.launch();
  const page = await (await browser.newContext({
    viewport: { width: 390, height: 844 }, deviceScaleFactor: 2,
  })).newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(base);
  await page.waitForSelector("text=Demo build");
  await page.screenshot({ path: out + "1-sign-in.png" });
  await page.getByText("Jose", { exact: false }).first().click();
  await page.waitForTimeout(800);
  await page.screenshot({ path: out + "2-home-employee.png" });
  await page.getByText("Payslips", { exact: true }).first().click();
  await page.waitForTimeout(600);
  await page.getByRole("button").nth(1).click();
  await page.waitForTimeout(800);
  await page.screenshot({ path: out + "3-payslip-detail.png" });
  await page.reload();
  await page.waitForSelector("text=Demo build");
  await page.getByText("Arjun", { exact: false }).first().click();
  await page.waitForTimeout(600);
  await page.getByText("Approvals", { exact: false }).first().click();
  await page.waitForTimeout(800);
  await page.screenshot({ path: out + "4-manager-approvals.png" });
  await browser.close();
  server.close();
  if (errors.length > 0) throw new Error(errors.join("\n"));
}

main().catch((e) => { console.error(e); process.exit(1); });
