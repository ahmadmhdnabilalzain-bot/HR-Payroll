// Takes the six review screenshots of the web export at 390 x 844,
// device scale factor 2, as JPEG under 300 KB each.
// Usage: node scripts/screens.mjs (after `pnpm --filter @payroll/mobile
// export:web`). Not part of `test`. These are web renders, not device
// screenshots: no simulator or phone is involved.
import { createServer } from "node:http";
import { readFileSync, existsSync, mkdirSync, statSync } from "node:fs";
import { extname, join } from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const root = new URL("../dist/", import.meta.url).pathname;
const out = new URL("../../../docs/mobile/screens/", import.meta.url)
  .pathname;
const MAX_BYTES = 300 * 1024;
const TYPES = { ".html": "text/html", ".js": "text/javascript",
  ".json": "application/json", ".ttf": "font/ttf", ".png": "image/png",
  ".ico": "image/x-icon", ".ttf.gz": "font/ttf" };

function serve() {
  return createServer((req, res) => {
    const url = (req.url ?? "/").split("?")[0];
    let file = join(root, url === "/" ? "index.html" : url);
    if (!existsSync(file)) file = join(root, "index.html");
    res.setHeader("content-type", TYPES[extname(file)] ?? "text/plain");
    res.end(readFileSync(file));
  }).listen(0);
}

const found = [];
async function shot(page, name) {
  const path = out + name;
  await page.screenshot({ path, type: "jpeg", quality: 82 });
  const size = statSync(path).size;
  found.push({ name, size });
  if (size > MAX_BYTES) throw new Error(`${name} is ${size} bytes`);
}

const tab = (page, label) =>
  page.getByRole("button", { name: label, exact: true }).last();
// A tile's name carries its count ("Approvals, 2 items waiting").
const tile = (page, label) =>
  page.getByRole("button", { name: new RegExp(`^${label}(,|$)`) }).first();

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
  await shot(page, "1-sign-in.jpg");

  const signIn = async (name) => {
    await page.goto(base);
    await page.waitForSelector("text=Demo build");
    await page.getByText(name, { exact: false }).first().click();
    await page.waitForTimeout(800);
  };

  await signIn("Jose");
  await shot(page, "2-home-employee.jpg");

  await tab(page, "Today").click();
  await page.waitForTimeout(800);
  await shot(page, "3-clock-in.jpg");

  await signIn("Jose");
  await tile(page, "Payslips").click();
  await page.waitForTimeout(600);
  await page.getByRole("button").nth(1).click();
  await page.waitForTimeout(800);
  await shot(page, "4-payslip-detail.jpg");

  await signIn("Jose");
  await tab(page, "Leave").click();
  await page.waitForTimeout(800);
  await shot(page, "5-leave.jpg");

  await signIn("Arjun");
  await tile(page, "Approvals").click();
  await page.waitForTimeout(800);
  await shot(page, "6-approvals.jpg");

  await browser.close();
  server.close();
  console.log(JSON.stringify(found));
  if (errors.length > 0) throw new Error(errors.join("\n"));
}

main().catch((e) => { console.error(e); process.exit(1); });
