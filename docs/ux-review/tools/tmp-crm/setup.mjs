import { open, go, shot } from "./lib.mjs";
const { browser, page } = await open(1440, 900);
await go(page, "#/setup");
console.log(await page.evaluate(() => { const out = []; 
  for (const el of document.querySelectorAll("main *")) { if (el.children.length === 0 && /crm|sales|contract|till|point of sale/i.test(el.innerText||"")) {
    const r = el.getBoundingClientRect(); out.push(el.tagName + ":" + el.innerText.slice(0,60) + " y=" + Math.round(r.top + scrollY)); } }
  return { out, pageH: document.documentElement.scrollHeight, rows: document.querySelectorAll("main li").length,
    heads: [...document.querySelectorAll("main h2")].map(h => h.innerText + "@" + Math.round(h.getBoundingClientRect().top + scrollY)) }; }));
const t = page.locator("main").getByText("CRM templates", { exact: true }).first();
await t.scrollIntoViewIfNeeded(); await page.waitForTimeout(400);
await shot(page, "story3-08-setup-crm-row");
await t.click(); await page.waitForTimeout(900);
console.log(await page.evaluate(() => location.hash));
await shot(page, "story3-09-crm-templates");
await browser.close();
