import { chromium, open, go, shot } from "./lib.mjs";
import { writeFileSync } from "node:fs";
const Q = ["trial balance","vat return","stock valuation","website insights","bank reconciliation","supplier bills","low stock","pipeline","sales","purchase orders","crm","journals","settlements","hiring budget","executive dashboard","audit trail"];
const SHOTS = (process.argv[2] || "").split(",").filter(Boolean);
const browser = await chromium.launch({ args: ["--disable-dev-shm-usage"] });
const { page } = await open(browser, { role: process.argv[3] || "hr" });
const res = [];
for (const q of Q) {
  await go(page, "#/", 500);
  await page.keyboard.press("Control+k");
  await page.waitForSelector('[role="combobox"]');
  await page.keyboard.type(q, { delay: 15 });
  await page.waitForTimeout(350);
  const rows = await page.evaluate(() => [...document.querySelectorAll('dialog[open] [role="option"]')].slice(0, 6).map((o) => ({
    group: o.closest('[role="group"]')?.getAttribute("aria-label"),
    label: o.querySelector("span")?.textContent, hint: o.querySelectorAll("span")[1]?.textContent || "" })));
  const total = await page.locator('dialog[open] [role="option"]').count();
  if (SHOTS.includes(q)) await shot(page, `palette-${q.replace(/ /g, "-")}--hr-desktop`);
  await page.keyboard.press("Enter");
  await page.waitForTimeout(900);
  const land = await page.evaluate(() => ({ hash: location.hash, h1: document.querySelector("main h1")?.innerText?.trim().slice(0, 70) ?? null }));
  res.push({ q, total, first: rows[0], next: rows.slice(1), ...land });
  console.log(`${q} | [${rows[0]?.group}] ${rows[0]?.label} (${rows[0]?.hint}) | ${land.hash} | ${land.h1} || next: ${rows.slice(1, 5).map((r) => `[${r.group}] ${r.label}`).join(" ; ")}`);
}
writeFileSync("../../docs/ux-review/tools/tmp-shell/palette.json", JSON.stringify(res, null, 1));
await browser.close();
