import { createRequire } from "node:module";
const require = createRequire(process.cwd() + "/");
const { chromium } = require("@playwright/test");
const out = "../../docs/ux-review/shots/purchase";
const browser = await chromium.launch({ args: ["--disable-dev-shm-usage"] });
async function mk(w, h, role, phone) { const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, isMobile: phone, hasTouch: phone });
  await ctx.addInitScript((r) => { try { localStorage.setItem("opening", "seen"); if (!sessionStorage.getItem("__ux_seeded")) { localStorage.setItem("signedIn", r); sessionStorage.setItem("__ux_seeded", "1"); } } catch {} }, role);
  const page = await ctx.newPage(); await page.goto("http://localhost:4317/"); await page.waitForSelector("main"); return { ctx, page }; }
const go = async (page, x) => { await page.evaluate((h) => { location.hash = h; }, x); await page.waitForTimeout(900); };
const M = () => { const cs = (e, k) => e ? Object.fromEntries(k.map((x) => [x, getComputedStyle(e)[x]])) : null; const main = document.querySelector("main"); const h1 = document.querySelector("h1");
  const strip = [...document.querySelectorAll("nav a")].find((a) => { const r = a.getBoundingClientRect(); return r.top > 135 && r.top < 175 && a.getAttribute("aria-current"); }) || [...document.querySelectorAll("nav a")].find((a) => { const r = a.getBoundingClientRect(); return r.top > 135 && r.top < 175; });
  const sub = h1 && h1.parentElement ? [...main.querySelectorAll("p")].find((p) => p.getBoundingClientRect().top > h1.getBoundingClientRect().bottom - 4) : null;
  const h2 = main.querySelector("h2"); const inp = [...main.querySelectorAll("input:not([type=checkbox]):not([type=radio]), select")].find((e) => e.getBoundingClientRect().width > 0);
  const lab = main.querySelector("label"); const crumb = document.querySelector("nav[aria-label*=readcrumb] , [class*=crumb]");
  const rows = [...main.querySelectorAll("li, tr, a, div")].filter((e) => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width > 700 && r.height > 40 && r.height < 110 && s.borderBottomWidth === "1px" && s.borderTopWidth === "0px"; });
  const cardOf = rows[0] ? (() => { let p = rows[0].parentElement; while (p && p !== main) { const s = getComputedStyle(p); if (s.backgroundColor !== "rgba(0, 0, 0, 0)" && s.borderTopLeftRadius !== "0px") return { cls: String(p.className).slice(0, 30), ...cs(p, ["backgroundColor", "borderRadius", "border", "padding", "boxShadow"]) }; p = p.parentElement; } return null; })() : null;
  return { hash: location.hash, h1: h1 ? { ...cs(h1, ["fontSize", "fontWeight"]), top: Math.round(h1.getBoundingClientRect().top), left: Math.round(h1.getBoundingClientRect().left) } : null, crumb: crumb ? crumb.innerText.replace(/\n/g, " ").slice(0, 40) : null,
    strip: strip ? { t: strip.innerText.slice(0, 20), ...cs(strip, ["fontSize", "fontWeight", "borderRadius", "backgroundColor", "color", "padding"]), h: Math.round(strip.getBoundingClientRect().height), top: Math.round(strip.getBoundingClientRect().top) } : null,
    sub: sub ? { t: sub.innerText.slice(0, 30), ...cs(sub, ["fontSize", "color", "maxWidth"]) } : null, h2: h2 ? { t: h2.innerText.slice(0, 20), ...cs(h2, ["fontSize", "fontWeight", "marginTop", "marginBottom"]) } : null,
    input: inp ? { ...cs(inp, ["fontSize", "borderRadius", "border", "backgroundColor"]), h: Math.round(inp.getBoundingClientRect().height), w: Math.round(inp.getBoundingClientRect().width) } : null, label: lab ? cs(lab, ["fontSize", "fontWeight", "color"]) : null,
    row: rows[0] ? { cls: String(rows[0].className).slice(0, 30), tag: rows[0].tagName, h: Math.round(rows[0].getBoundingClientRect().height), ...cs(rows[0], ["padding", "borderBottom"]) } : null, cardOf, mainPadL: Math.round(main.getBoundingClientRect().left), contentL: Math.round((main.querySelector("h1,h2,p") || main).getBoundingClientRect().left) }; };
{ const { ctx, page } = await mk(1440, 900, "hr", false);
  for (const r of ["#/", "#/setup", "#/setup/rules/leave", "#/setup/rules/end-of-service", "#/setup/pro", "#/setup/access/users", "#/setup/erp/gl", "#/setup/connectors", "#/setup/structure/jobs", "#/setup/wps-route", "#/second-step", "#/security-review", "#/workflow", "#/dimport", "#/config-versions", "#/setup/privacy/settings", "#/setup/more/whatsapp", "#/setup/rules/packs", "#/setup/request-templates", "#/setup/structure/grades", "#/setup/auditor", "#/setup/access/review", "#/setup/data/location", "#/setup/rule-change"]) { await go(page, r); console.log(JSON.stringify(await page.evaluate(M))); }
  await go(page, "#/security-review"); console.log("secrev overlap", JSON.stringify(await page.evaluate(() => { const h = document.querySelector("h1").getBoundingClientRect(); const n = [...document.querySelectorAll("nav")].map((x) => x.getBoundingClientRect()).filter((r) => r.top > 130 && r.top < 180)[0]; return { h1top: h.top, h1bottom: h.bottom, stripTop: n?.top, stripBottom: n?.bottom }; })));
  await ctx.close(); }
{ const { ctx, page } = await mk(1440, 900, "gm", false);
  for (const r of ["#/purchase", "#/purchase/requisitions", "#/purchase/settings", "#/purchase/requisitions/new", "#/stock/items", "#/stock/valuation"]) { await go(page, r); console.log(JSON.stringify(await page.evaluate(M))); }
  await go(page, "#/purchase/requisitions"); console.log("rail active:", await page.evaluate(() => [...document.querySelectorAll("aside a[aria-current], nav a[aria-current]")].map((a) => a.innerText.replace(/\n/g, " ").slice(0, 25)).join(" | ")));
  await go(page, "#/purchase/settings"); console.log("rail active:", await page.evaluate(() => [...document.querySelectorAll("aside a[aria-current], nav a[aria-current]")].map((a) => a.innerText.replace(/\n/g, " ").slice(0, 25)).join(" | ")));
  await go(page, "#/stock/items"); console.log("rail active:", await page.evaluate(() => [...document.querySelectorAll("aside a[aria-current], nav a[aria-current]")].map((a) => a.innerText.replace(/\n/g, " ").slice(0, 25)).join(" | ")));
  // search palette findability
  for (const q of ["purchase orders", "stock items", "low stock", "three-way"]) { await page.keyboard.press("Escape"); const sb = page.getByPlaceholder(/Ask, search/).first(); await sb.click(); await sb.fill(""); await page.keyboard.type(q, { delay: 30 }); await page.waitForTimeout(700); console.log("search", q, "->", await page.evaluate(() => [...document.querySelectorAll("[role=option]")].slice(0, 4).map((o) => o.innerText.replace(/\n/g, " / ").slice(0, 50)).join(" || "))); }
  await ctx.close(); }
{ const { ctx, page } = await mk(390, 844, "gm", true);
  await go(page, "#/purchase/bills/pi-s3"); await page.evaluate(() => { const t = document.querySelector("main table"); t.scrollIntoView({ block: "center" }); }); await page.waitForTimeout(400);
  await page.screenshot({ path: `${out}/bill-match-table--gm-phone.jpg`, type: "jpeg", quality: 58 });
  console.log("phone match", JSON.stringify(await page.evaluate(() => { const t = document.querySelector("main table"); const p = t.parentElement; const bar = [...document.querySelectorAll("button, a")].find((b) => /Log arrival/.test(b.innerText)); const br = bar?.getBoundingClientRect(); return { tableW: t.scrollWidth, wrapW: p.clientWidth, wrapOverflow: getComputedStyle(p).overflowX, logArrival: br ? [Math.round(br.top), Math.round(br.height), getComputedStyle(bar).position, getComputedStyle(bar.parentElement).position] : null }; })));
  await go(page, "#/stock/valuation"); await page.evaluate(() => document.querySelector("main table").scrollIntoView({ block: "center" })); await page.waitForTimeout(300); await page.screenshot({ path: `${out}/stock-valuation-table--gm-phone.jpg`, type: "jpeg", quality: 58 });
  await ctx.close(); }
await browser.close();
