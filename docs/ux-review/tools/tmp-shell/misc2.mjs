import { chromium, open, go, shot } from "./lib.mjs";
const browser = await chromium.launch({ args: ["--disable-dev-shm-usage"] });
const log = (...a) => console.log(...a);
{
  const { ctx, page } = await open(browser, { role: "hr" });
  log("tabbar", await page.evaluate(() => [...document.querySelectorAll("a, button, [role=tab]")].filter((e) => { const r = e.getBoundingClientRect(); return r.top > 90 && r.top < 135 && r.left > 216 && r.width > 0; }).map((e) => `${e.tagName} role=${e.getAttribute("role")} aria="${e.getAttribute("aria-label")}" text="${e.innerText.trim().slice(0, 30)}" ${Math.round(e.getBoundingClientRect().width)}x${Math.round(e.getBoundingClientRect().height)} font=${getComputedStyle(e).fontSize} cls=${String(e.className).split(" ")[0]}`)));
  await page.getByRole("button", { name: "Display and language" }).click(); await page.waitForTimeout(500);
  await shot(page, "menu-display--hr-desktop");
  log("display", await page.evaluate(() => [...document.querySelectorAll('[role="group"][aria-label="Display and language"] button, [role="group"][aria-label="Display and language"] [role]')].map((e) => `${e.innerText.trim().replace(/\n/g, "/").slice(0, 30)}[${Math.round(e.getBoundingClientRect().width)}x${Math.round(e.getBoundingClientRect().height)}]`)));
  await page.keyboard.press("Escape"); await page.waitForTimeout(300);
  const plus = page.locator("a, button").filter({ hasText: /^$/ }).locator("visible=true");
  const box = await page.evaluate(() => { const e = [...document.querySelectorAll("button")].find((e) => { const r = e.getBoundingClientRect(); return r.top > 90 && r.top < 135 && r.left > 216 && r.width < 50 && r.width > 0; }); const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
  await page.mouse.click(box[0], box[1]); await page.waitForTimeout(600);
  await page.keyboard.type("pipeline", { delay: 20 }); await page.waitForTimeout(400);
  await shot(page, "tab-plus--hr-desktop");
  await page.keyboard.press("Enter"); await page.waitForTimeout(1000);
  await go(page, "#/crm/pipeline", 800);
  await page.mouse.click(box[0] + 200, box[1]).catch(() => {});
  log("after +:", await page.evaluate(() => location.hash + " tabs=" + [...document.querySelectorAll("a, button, [role=tab]")].filter((e) => { const r = e.getBoundingClientRect(); return r.top > 90 && r.top < 135 && r.left > 216 && r.width > 0; }).map((e) => e.innerText.trim().slice(0, 24)).join(" | ")));
  await shot(page, "doctabs-two--hr-desktop");
  await ctx.close();
}
{
  const { ctx, page } = await open(browser, { role: "hr", vp: "phone" });
  await page.getByRole("button", { name: /^(FK )?Signed in as/ }).click().catch(async () => { await page.locator('header button[aria-haspopup="menu"]').last().click(); });
  await page.waitForTimeout(600);
  await shot(page, "menu-person--hr-phone");
  await page.keyboard.press("Escape");
  await page.locator('nav[data-vt="phone"] button').click(); await page.waitForTimeout(600);
  log("more pills", await page.evaluate(() => { const n = document.querySelector("dialog[open] nav"); return { scrollW: n.scrollWidth, clientW: n.clientWidth, ovf: getComputedStyle(n).overflowX, mask: getComputedStyle(n).maskImage }; }));
  await ctx.close();
}
await browser.close();
