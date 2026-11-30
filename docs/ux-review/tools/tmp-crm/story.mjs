import { open, shot } from "./lib.mjs";
const { browser, page } = await open(1440, 900);
const log = (...a) => console.log(...a);
const step = async (name, fn) => { try { await fn(); await page.waitForTimeout(700);
  await shot(page, name); log("OK", name, "|", await page.evaluate(() => location.hash), "|",
    await page.evaluate(() => (document.querySelector("main h1")||{}).innerText)); }
  catch (e) { log("FAIL", name, String(e).slice(0, 300)); await shot(page, name + "-FAIL").catch(()=>{}); } };
await step("story3-01-search-crm", async () => {
  await page.getByRole("button", { name: /Ask, search or run/ }).first().click();
  await page.waitForTimeout(500); await page.keyboard.type("crm", { delay: 60 });
  await page.waitForTimeout(600);
  log("results:", await page.evaluate(() => [...document.querySelectorAll("[role=option], [role=dialog] a, [role=dialog] li")]
    .slice(0, 14).map((o) => o.tagName + ":" + (o.getAttribute("role")||"") + ":" + o.innerText.replace(/\n/g, " / "))));
});
await step("story3-02-overview", async () => {
  await page.getByText("CRM overview").first().click({ timeout: 5000 });
});
log("links named Pipeline:", await page.evaluate(() => [...document.querySelectorAll("a")]
  .filter((a) => /pipeline/i.test(a.innerText)).map((a) => a.innerText + " -> " + a.getAttribute("href"))));
await step("story3-03-pipeline", async () => {
  await page.getByRole("link", { name: "Pipeline", exact: true }).first().click();
});
await step("story3-04-forecast-explain", async () => {
  const f = page.getByText("Weighted forecast").first();
  log("explain triggers:", await page.evaluate(() => [...document.querySelectorAll("main button, main [role=button]")]
    .slice(0, 8).map((b) => b.tagName + ":" + b.className.slice(0, 30) + ":" + b.innerText.slice(0, 30) + ":" + (b.getAttribute("aria-label")||""))));
  await page.locator("main").getByRole("button", { name: /380,550/ }).first().click({ timeout: 5000 });
  await page.waitForTimeout(600);
  log("dialog:", await page.evaluate(() => { const d = document.querySelector("[role=dialog], aside[aria-label], dialog[open]");
    if (!d) return null; const r = d.getBoundingClientRect(); const s = getComputedStyle(d);
    return { tag: d.tagName, cls: d.className, x: r.x, y: r.y, w: r.width, h: r.height, pad: s.padding, radius: s.borderRadius,
      text: d.innerText.slice(0, 900) }; }));
});
await page.keyboard.press("Escape"); await page.waitForTimeout(500);
await step("story3-05-opportunity", async () => {
  const l = page.getByRole("link", { name: /Marsa Fresh Foods: working-capital facility/ }).first();
  const r = await l.boundingBox({ timeout: 5000 }); log("opp link box before click", r);
  await l.click();
});
log("tabs on opp page:", await page.evaluate(() => [...document.querySelectorAll("main nav a, main a")]
  .map((a) => a.innerText).filter(Boolean).slice(0, 30)));
await step("story3-06-quotations-tab", async () => {
  await page.getByRole("link", { name: "Quotations", exact: true }).first().click({ timeout: 4000 });
});
await step("story3-07-quote", async () => {
  await page.getByRole("link", { name: /Q-S01/ }).first().click({ timeout: 4000 });
});
await step("story3-08-setup", async () => {
  await page.getByRole("link", { name: /^Setup/ }).first().click({ timeout: 4000 });
});
log("setup links crm:", await page.evaluate(() => [...document.querySelectorAll("a")]
  .filter((a) => /crm/i.test(a.innerText)).map((a) => a.innerText.replace(/\n/g," / ") + " -> " + a.getAttribute("href") + " y=" + Math.round(a.getBoundingClientRect().top + scrollY))));
await step("story3-09-crm-templates", async () => {
  await page.getByRole("link", { name: /CRM templates/ }).first().click({ timeout: 4000 });
});
await browser.close();
