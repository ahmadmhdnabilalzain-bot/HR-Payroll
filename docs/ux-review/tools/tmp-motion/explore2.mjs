import { open } from "./lib.mjs";
const { browser, page } = await open();
for (const h of ["#/people", "#/reports/summary", "#/time-off", "#/crm", "#/ledger/journals", "#/pay-run/review"]) {
  await page.evaluate((x) => { location.hash = x; }, h); await page.waitForTimeout(900);
  console.log(h, JSON.stringify(await page.evaluate(() => { const t = (el) => (el.innerText || el.getAttribute("aria-label") || "").trim().replace(/\s+/g, " ").slice(0, 28);
    return { h1: document.querySelector("main h1")?.innerText, group: [...document.querySelectorAll("[data-vt='tabs'] a")].map((a) => t(a) + "=" + a.getAttribute("href")).slice(0, 8),
      glide: [...document.querySelectorAll("[data-glide]")].map((g) => g.dataset.glide + ":" + [...g.children].slice(0, 6).map(t).join("|")),
      roletab: [...document.querySelectorAll("[role=tab]")].map(t).slice(0, 8), pressed: [...document.querySelectorAll("main [aria-pressed]")].map(t).slice(0, 8),
      btn: [...document.querySelectorAll("main button")].filter((b) => b.getBoundingClientRect().width > 0).map(t).filter(Boolean).slice(0, 14) }; })));
}
await browser.close();
