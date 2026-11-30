import { chromium, open, go, shot } from "./lib.mjs";
import { writeFileSync } from "node:fs";
const browser = await chromium.launch({ args: ["--disable-dev-shm-usage"] });
const all = {};
for (const role of ["hr", "gm", "manager", "employee", "it"]) {
  const { ctx, page } = await open(browser, { role });
  const rail = await page.evaluate(() => [...document.querySelectorAll("aside [data-row]")].map((li) => {
    const a = li.querySelector("a"); const r = a.getBoundingClientRect();
    return { id: li.dataset.row, text: a.innerText.replace(/\n/g, " "), href: a.getAttribute("href"), h: Math.round(r.height), w: Math.round(r.width) };
  }));
  await page.getByRole("button", { name: "All pages", exact: true }).click();
  await page.waitForTimeout(600);
  if (role === "hr") await shot(page, "allpages--hr-desktop");
  const pills = await page.evaluate(() => [...document.querySelectorAll('dialog[open] nav button')].map((b) => b.innerText));
  const sections = {};
  for (const p of pills) {
    await page.locator('dialog[open] nav button', { hasText: new RegExp(`^${p}$`) }).click();
    await page.waitForTimeout(350);
    sections[p] = await page.evaluate(() => [...document.querySelectorAll('dialog[open] section[aria-labelledby^="ix-"]')].filter((s) => !s.getAttribute("aria-labelledby").startsWith("ix-side")).map((s) => ({
      group: s.querySelector("h3").innerText, rows: [...s.querySelectorAll("a[data-area]")].map((a) => [a.dataset.area, a.querySelector("span").innerText, a.getAttribute("href")]) })));
    if (role === "hr" && p === "Reports") await shot(page, "allpages-reports--hr-desktop");
    if (role === "hr" && p === "Pay") await shot(page, "allpages-pay--hr-desktop");
  }
  all[role] = { rail, pills, sections };
  console.log(role, "RAIL:", rail.map((r) => `${r.text}->${r.href}`).join(" | "));
  for (const [p, gs] of Object.entries(sections)) console.log("  ", p, gs.reduce((n, g) => n + g.rows.length, 0), "pages:", gs.map((g) => `${g.group}(${g.rows.length})`).join(", "));
  await ctx.close();
}
writeFileSync("../../docs/ux-review/tools/tmp-shell/nav.json", JSON.stringify(all, null, 1));
await browser.close();
