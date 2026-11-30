import { chromium, open, go, shot } from "./lib.mjs";
const browser = await chromium.launch({ args: ["--disable-dev-shm-usage"] });
const log = (...a) => console.log(...a);
// sign-in
for (const vp of ["desktop", "phone"]) {
  const { ctx, page } = await open(browser, { vp, signedOut: true });
  await page.waitForTimeout(500);
  await shot(page, `signin--none-${vp}`);
  log("signin", vp, await page.evaluate(() => ({ h1: document.querySelector("h1")?.innerText, btns: [...document.querySelectorAll("button, a[href]")].filter((b) => b.getBoundingClientRect().width > 0).map((b) => `${b.innerText.trim().replace(/\n/g, "/").slice(0, 40)}[${Math.round(b.getBoundingClientRect().width)}x${Math.round(b.getBoundingClientRect().height)}]`), fonts: [...new Set([...document.querySelectorAll("body *")].filter((e) => e.childNodes.length && [...e.childNodes].some((n) => n.nodeType === 3 && n.nodeValue.trim())).map((e) => getComputedStyle(e).fontSize))] })));
  await ctx.close();
}
// desktop hr: menus, scrollLeft, hide amounts, tab plus
{
  const { ctx, page } = await open(browser, { role: "hr" });
  await go(page, "#/ledger/journals", 1500);
  log("journals strip", await page.evaluate(() => { const u = document.querySelector('nav[data-vt="tabs"] ul'); const c = u.querySelector('[aria-current="page"]'); const r = c?.getBoundingClientRect(); return { scrollLeft: u.scrollLeft, currentLeft: r && Math.round(r.left), currentRight: r && Math.round(r.right), vw: innerWidth, idx: [...u.querySelectorAll("a")].indexOf(c) }; }));
  await go(page, "#/purchase/orders", 1500);
  log("po strip", await page.evaluate(() => { const u = document.querySelector('nav[data-vt="tabs"] ul'); const c = u.querySelector('[aria-current="page"]'); const r = c?.getBoundingClientRect(); return { scrollLeft: u.scrollLeft, currentLeft: r && Math.round(r.left), idx: [...u.querySelectorAll("a")].indexOf(c) }; }));
  // click from a fresh in-app link to see if it scrolls into view
  await go(page, "#/", 600);
  await page.getByRole("button", { name: /^Signed in as/ }).click(); await page.waitForTimeout(400);
  await shot(page, "menu-person--hr-desktop");
  log("person menu", await page.evaluate(() => [...document.querySelectorAll('[role="menu"] [role^="menuitem"], [role="menu"] a, [role="menu"] button')].map((e) => `${e.innerText.trim().replace(/\n/g, " / ").slice(0, 50)}[h${Math.round(e.getBoundingClientRect().height)}]`)));
  await page.keyboard.press("Escape"); await page.waitForTimeout(200);
  const disp = page.locator('header button[aria-haspopup]').filter({ hasNot: page.locator("text=Signed in") });
  log("header buttons", await page.evaluate(() => [...document.querySelectorAll("header button, header a")].map((b) => `${(b.getAttribute("aria-label") || b.innerText || "").trim().replace(/\n/g, " ").slice(0, 34)}[${Math.round(b.getBoundingClientRect().width)}x${Math.round(b.getBoundingClientRect().height)}]`)));
  await page.locator('header button[aria-label*="isplay" i], header button[title*="isplay" i]').first().click().catch((e) => log("display click fail", String(e).slice(0, 80)));
  await page.waitForTimeout(400);
  await shot(page, "menu-display--hr-desktop");
  log("display menu", await page.evaluate(() => [...document.querySelectorAll('[role="menu"] *, [role="dialog"] *')].filter((e) => /menuitem|radio|button/i.test(e.getAttribute("role") || e.tagName)).map((e) => e.innerText.trim().replace(/\n/g, " / ").slice(0, 40) + `[h${Math.round(e.getBoundingClientRect().height)}]`)));
  await page.keyboard.press("Escape"); await page.waitForTimeout(200);
  // hide amounts
  await page.getByRole("button", { name: "Hide amounts" }).click(); await page.waitForTimeout(700);
  await shot(page, "home-hidden--hr-desktop");
  log("hidden: visible digits near AED", await page.evaluate(() => (document.querySelector("main").innerText.match(/AED[^\n]{0,14}/g) || []).slice(0, 8)));
  log("hidden: any raw amount left", await page.evaluate(() => (document.querySelector("main").innerText.match(/\d{2,3},\d{3}/g) || []).slice(0, 8)));
  await page.getByRole("button", { name: "Show amounts" }).click();
  // doc tab +
  await page.locator('button[aria-label*="tab" i]').first().click().catch((e) => log("plus fail", String(e).slice(0, 80)));
  await page.waitForTimeout(500);
  await shot(page, "tab-plus--hr-desktop");
  await page.keyboard.type("people"); await page.waitForTimeout(300); await page.keyboard.press("Enter"); await page.waitForTimeout(900);
  await go(page, "#/crm/pipeline", 900);
  log("doc tabs", await page.evaluate(() => { const n = document.querySelector('[data-vt="doctabs"], [class*="strip"]'); return [...document.querySelectorAll('[role="tab"], [class*="_tab_"]')].filter((e) => e.getBoundingClientRect().top < 135 && e.getBoundingClientRect().top > 90).map((e) => `${e.innerText.trim().slice(0, 30)}[${Math.round(e.getBoundingClientRect().width)}x${Math.round(e.getBoundingClientRect().height)}]`); }));
  await shot(page, "doctabs-two--hr-desktop");
  // folded rail
  await page.getByRole("button", { name: "Fold the rail" }).click(); await page.waitForTimeout(500);
  await shot(page, "rail-folded--hr-desktop");
  log("folded rail w", await page.evaluate(() => Math.round(document.querySelector("aside").getBoundingClientRect().width)));
  await ctx.close();
}
// phone: More sheet, person menu
{
  const { ctx, page } = await open(browser, { role: "hr", vp: "phone", scheme: "light" });
  log("phone bars", await page.evaluate(() => { const o = []; for (const el of document.querySelectorAll("body *")) { const s = getComputedStyle(el); if ((s.position === "fixed" || s.position === "sticky") && el.getBoundingClientRect().width > 300) { const r = el.getBoundingClientRect(); o.push(`${el.tagName.toLowerCase()}.${String(el.className).split(" ")[0]} ${s.position} top=${Math.round(r.top)} h=${Math.round(r.height)} text="${el.innerText.trim().replace(/\n/g, " ").slice(0, 40)}"`); } } return o; }));
  log("phone tabs", await page.evaluate(() => [...document.querySelectorAll('nav[data-vt="phone"] > *')].map((e) => `${e.innerText.trim()}[${Math.round(e.getBoundingClientRect().width)}x${Math.round(e.getBoundingClientRect().height)}] font=${getComputedStyle(e).fontSize}/${getComputedStyle(e.querySelector("span")).fontSize}`)));
  log("phone header", await page.evaluate(() => [...document.querySelectorAll("header button, header a")].filter((b) => b.getBoundingClientRect().width > 0).map((b) => `${(b.getAttribute("aria-label") || b.innerText || "").trim().replace(/\n/g, " ").slice(0, 30)}[${Math.round(b.getBoundingClientRect().width)}x${Math.round(b.getBoundingClientRect().height)}]`)));
  await page.locator('nav[data-vt="phone"] button').click(); await page.waitForTimeout(700);
  await shot(page, "more--hr-phone");
  log("more sheet", await page.evaluate(() => ({ title: document.querySelector("dialog[open] h2")?.innerText, rows: document.querySelectorAll("dialog[open] a[data-area]").length, pills: [...document.querySelectorAll("dialog[open] nav button")].map((b) => `${b.innerText}[h${Math.round(b.getBoundingClientRect().height)}]`), scrollH: document.querySelector("dialog[open]").scrollHeight })));
  await page.keyboard.press("Escape"); await page.waitForTimeout(300);
  await page.locator('nav[data-vt="phone"] a').nth(2).click(); await page.waitForTimeout(900);
  await shot(page, "section-people--hr-phone");
  log("phone people slot ->", await page.evaluate(() => location.hash + " | " + document.querySelector("main h1")?.innerText));
  await go(page, "#/", 500);
  await page.locator("header button").last().click(); await page.waitForTimeout(500);
  await shot(page, "menu-person--hr-phone");
  await ctx.close();
}
await browser.close();
