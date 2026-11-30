import { createRequire } from "node:module";
const require = createRequire(process.cwd() + "/");
const { chromium } = require("@playwright/test");
const out = "../../docs/ux-review/shots/purchase";
const browser = await chromium.launch({ args: ["--disable-dev-shm-usage"] });
async function mk(vp, role) {
  const VP = { desktop: [1440, 900], laptop: [1280, 720], phone: [390, 844] }; const [w, h] = VP[vp];
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, isMobile: vp === "phone", hasTouch: vp === "phone" });
  await ctx.addInitScript((r) => { try { localStorage.setItem("opening", "seen"); if (!sessionStorage.getItem("__ux_seeded")) { localStorage.setItem("signedIn", r); sessionStorage.setItem("__ux_seeded", "1"); } } catch {} }, role);
  const page = await ctx.newPage(); await page.goto("http://localhost:4317/"); await page.waitForSelector("main"); return { ctx, page };
}
const go = async (page, x) => { await page.evaluate((h) => { location.hash = h; }, x); await page.waitForTimeout(900); };
const snap = (page, n) => page.screenshot({ path: `${out}/${n}.jpg`, type: "jpeg", quality: 58 });
for (const vp of ["laptop", "phone"]) {
  const { ctx, page } = await mk(vp, "manager");
  await go(page, "#/purchase/requisitions/req-s2"); await snap(page, `mgr-req2-top--${vp}`);
  const so = page.locator("main").getByRole("button", { name: /^Sign off/ }).first();
  console.log(vp, "signoff top", await so.evaluate((e) => Math.round(e.getBoundingClientRect().top + scrollY)), "docH", await page.evaluate(() => document.documentElement.scrollHeight));
  await so.scrollIntoViewIfNeeded(); await page.waitForTimeout(300); await snap(page, `mgr-req2-actions--${vp}`);
  console.log(await page.evaluate(() => [...document.querySelectorAll("main button")].map((b) => { const s = getComputedStyle(b); const r = b.getBoundingClientRect(); return b.innerText.trim() + " | " + [s.fontSize, s.fontWeight, s.backgroundColor, s.color, s.borderRadius, Math.round(r.width) + "x" + Math.round(r.height), s.border].join(" "); }).join("\n")));
  await so.click(); await page.waitForTimeout(350); await snap(page, `mgr-req2-signed--${vp}`);
  console.log("toast", await page.evaluate(() => { const t = document.querySelector("[role=status], [aria-live]"); return t ? t.innerText.slice(0, 80) : null; }), "anims", await page.evaluate(() => document.getAnimations().map((a) => (a.animationName || a.transitionProperty || "waapi") + ":" + a.effect?.getTiming().duration).join(",")));
  await ctx.close();
}
// form errors
for (const vp of ["desktop", "phone"]) {
  const { ctx, page } = await mk(vp, "gm");
  await go(page, "#/purchase/requisitions/new");
  await page.locator("main").getByRole("button", { name: /Save the draft/ }).click(); await page.waitForTimeout(500);
  await page.screenshot({ path: `${out}/req-new-errors--${vp}.jpg`, type: "jpeg", quality: 58, fullPage: vp === "desktop" });
  console.log(vp, "errors:", await page.evaluate(() => [...document.querySelectorAll("main [role=alert], main [aria-invalid=true], main [class*=err], main [class*=Err]")].map((e) => { const s = getComputedStyle(e); return e.tagName + "." + String(e.className).slice(0, 30) + " '" + (e.innerText || "").slice(0, 60) + "' " + s.color + " " + s.fontSize + " border:" + s.borderColor; }).join("\n")), "focus:", await page.evaluate(() => document.activeElement.tagName + " " + (document.activeElement.id || "")));
  console.log(await page.evaluate(() => [...document.querySelectorAll("main label, main input, main select, main textarea")].slice(0, 12).map((e) => { const s = getComputedStyle(e); const r = e.getBoundingClientRect(); return e.tagName + " " + (e.innerText || "").slice(0, 30) + " " + s.fontSize + "/" + s.fontWeight + " " + Math.round(r.width) + "x" + Math.round(r.height) + " r" + s.borderRadius + " req=" + (e.required || e.getAttribute("aria-required")); }).join("\n")));
  await ctx.close();
}
// measurements on lists & details as gm desktop
{
  const { ctx, page } = await mk("desktop", "gm");
  const M = () => { const q = (s) => document.querySelector(s); const cs = (e, k) => e ? Object.fromEntries(k.map((x) => [x, getComputedStyle(e)[x]])) : null;
    const main = q("main"); const h1 = main.querySelector("h1"); const pills = [...main.querySelectorAll("nav a, [role=tablist] a, [role=tablist] button")];
    const card = [...main.querySelectorAll("li, article, section, div")].find((e) => { const s = getComputedStyle(e); const r = e.getBoundingClientRect(); return s.borderTopWidth !== "0px" && s.borderTopLeftRadius !== "0px" && r.width > 600 && r.height > 50 && r.height < 200 && s.backgroundColor !== "rgba(0, 0, 0, 0)"; });
    const th = main.querySelector("th"), td = main.querySelector("tbody td"); const ths = [...main.querySelectorAll("thead th")].map((t) => t.innerText + ":" + getComputedStyle(t).textAlign); const tds = [...(main.querySelector("tbody tr")?.children || [])].map((t) => getComputedStyle(t).textAlign + "/" + getComputedStyle(t).fontVariantNumeric);
    const money = main.querySelector("[class*=money], [class*=Money], [class*=amount]");
    const status = [...main.querySelectorAll("span, mark, strong")].find((e) => /Waiting|Sent|Entered|Recorded|Ordered|Does not match/.test(e.innerText) && e.children.length === 0 && getComputedStyle(e).borderTopWidth !== "0px");
    const btns = [...main.querySelectorAll("button, a")].filter((b) => { const s = getComputedStyle(b); return s.backgroundColor === "rgb(16, 21, 28)" && b.getBoundingClientRect().width > 0; }).map((b) => b.innerText.trim().slice(0, 25));
    const pillSel = pills.find((p) => /^(Requisitions|Items|Orders|Valuation)$/.test(p.innerText.trim()));
    return { hash: location.hash, h1: cs(h1, ["fontSize", "fontWeight", "lineHeight"]), h1top: Math.round(h1.getBoundingClientRect().top), pill: pillSel ? { ...cs(pillSel, ["fontSize", "fontWeight", "borderRadius", "paddingLeft", "backgroundColor", "color"]), h: Math.round(pillSel.getBoundingClientRect().height) } : null,
      card: card ? { cls: String(card.className).slice(0, 40), ...cs(card, ["padding", "borderRadius", "border", "backgroundColor", "boxShadow"]), h: Math.round(card.getBoundingClientRect().height) } : null,
      th: cs(th, ["fontSize", "fontWeight", "color", "padding", "backgroundColor", "textAlign", "borderBottom"]), td: td ? { ...cs(td, ["fontSize", "padding", "fontVariantNumeric", "borderBottom"]), rowH: Math.round(td.parentElement.getBoundingClientRect().height) } : null, ths, tds,
      status: status ? { t: status.innerText, ...cs(status, ["fontSize", "fontWeight", "padding", "borderRadius", "border", "backgroundColor", "color"]) } : null, darkBtns: btns, bodyBg: getComputedStyle(document.body).backgroundColor, mainBg: getComputedStyle(main).backgroundColor }; };
  for (const r of ["#/", "#/purchase/requisitions", "#/purchase/orders", "#/purchase/orders/po-s2", "#/purchase/bills/pi-s3", "#/purchase/commitments", "#/stock/items", "#/stock/valuation", "#/stock/movements", "#/stock/low", "#/stock/counts"]) { await go(page, r); console.log(JSON.stringify(await page.evaluate(M))); }
  // hover state on a list card
  await go(page, "#/purchase/requisitions"); const c = page.locator("main a", { hasText: "REQ-0002" }).first(); const li = c.locator("xpath=ancestor::li[1]");
  const before = await li.evaluate((e) => getComputedStyle(e).backgroundColor + getComputedStyle(e).cursor + getComputedStyle(e).borderColor).catch(() => "no li"); await li.hover().catch(() => {}); await page.waitForTimeout(300);
  console.log("card hover", before, "->", await li.evaluate((e) => getComputedStyle(e).backgroundColor + getComputedStyle(e).cursor + getComputedStyle(e).borderColor).catch(() => ""));
  const bb = await li.boundingBox().catch(() => null); if (bb) { await page.mouse.click(bb.x + bb.width / 2, bb.y + bb.height / 2); await page.waitForTimeout(500); console.log("click card middle ->", await page.evaluate(() => location.hash)); }
  await ctx.close();
}
await browser.close();
