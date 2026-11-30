import { createRequire } from "node:module";
const require = createRequire(process.cwd() + "/");
const { chromium } = require("@playwright/test");
const VP = { desktop: [1440, 900], laptop: [1280, 720], phone: [390, 844] };
const vp = process.argv[2] || "desktop";
const out = "../../docs/ux-review/shots/hrpay";
const [w, h] = VP[vp];
const b = await chromium.launch({ args: ["--disable-dev-shm-usage"] });
const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, isMobile: vp === "phone", hasTouch: vp === "phone" });
await ctx.addInitScript(() => {
  localStorage.setItem("opening", "seen");
  if (!localStorage.getItem("signedIn")) localStorage.setItem("signedIn", "hr");
});
const p = await ctx.newPage();
p.on("pageerror", (e) => console.log("PAGEERROR", String(e).slice(0, 200)));
let n = 0;
const shot = async (name, full) => { n++; const f = `${out}/demo-${String(n).padStart(2, "0")}-${name}--${vp}.jpg`; await p.screenshot({ path: f, type: "jpeg", quality: 58, fullPage: !!full }); console.log("shot", f); };
const step = async (name, fn) => { try { await fn(); } catch (e) { console.log("FAIL", name, String(e).slice(0, 300)); } };
const info = async (label, sel) => { try { const r = await p.evaluate((s) => { const el = document.querySelector(s); if (!el) return null; const c = getComputedStyle(el); const r = el.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height), x: Math.round(r.x), y: Math.round(r.y), pad: c.padding, radius: c.borderRadius, bg: c.backgroundColor, shadow: c.boxShadow.slice(0, 80), cls: el.className, anim: c.animationName, trans: c.transition.slice(0, 100) }; }, sel); console.log("INFO", label, JSON.stringify(r)); } catch (e) { console.log("INFOFAIL", label); } };
const role = async (re) => { await p.getByRole("button", { name: /^Signed in as/ }).click(); await p.waitForTimeout(350); await shotMenuOnce(); await p.getByRole("menuitemradio", { name: re }).click(); await p.waitForTimeout(900); };
let menuShot = false; const shotMenuOnce = async () => { if (!menuShot) { menuShot = true; await shot("role-menu"); } };
const go = async (hash) => { await p.evaluate((x) => { location.hash = x; }, hash); await p.waitForTimeout(900); };
await p.goto("http://localhost:4317/"); await p.waitForSelector("main"); await p.waitForTimeout(1200);
await shot("home-hr");
await step("why", async () => { await p.getByRole("button", { name: /Why this number/ }).first().click(); await p.waitForTimeout(150); await shot("why-drawer-150ms"); await p.waitForTimeout(700); await shot("why-drawer"); await info("dialog", "[role=dialog]"); await p.keyboard.press("Escape"); await p.waitForTimeout(500); });
for (let i = 0; i < 2; i++) {
  await step("bank" + i, async () => {
    await p.getByRole("button", { name: "Enter bank details" }).first().click(); await p.waitForTimeout(700);
    await shot(`iban-form-${i}-empty`); if (i === 0) await info("dialog", "[role=dialog]");
    await p.getByRole("button", { name: "Fill from bank letter" }).click(); await p.waitForTimeout(500);
    await shot(`iban-form-${i}-filled`);
    await p.getByRole("button", { name: "Save and check" }).click(); await p.waitForTimeout(450);
    await shot(`after-save-${i}-toast`);
    console.log("TOASTS", await p.evaluate(() => [...document.querySelectorAll("[role=status],[role=alert],[aria-live]")].map((e) => { const r = e.getBoundingClientRect(); const c = getComputedStyle(e); return { t: e.innerText.slice(0, 120), cls: String(e.className).slice(0, 60), x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), fs: c.fontSize, bg: c.backgroundColor, radius: c.borderRadius }; }).filter((x) => x.t)));
    await p.waitForTimeout(1300);
  });
}
await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(4500); await shot("home-ready-for-signoff");
await step("gm", async () => { await role(/General manager/); await shot("home-gm-waits"); await p.getByRole("button", { name: "Sign off October pay" }).click(); await p.waitForTimeout(250); await shot("signoff-250ms"); await p.waitForTimeout(1500); await shot("signoff-result"); });
await step("file", async () => { const l = p.getByRole("link", { name: /Open the salary file/ }).or(p.getByRole("button", { name: /Open the salary file/ })); await l.first().click(); await p.waitForTimeout(1000); console.log("HASH", await p.evaluate(() => location.hash)); await shot("salary-file"); await shot("salary-file-full", true); });
await step("hr", async () => { await role(/HR manager/); await go("#/pay-run/settlements"); await shot("settlements-list"); });
await step("james", async () => { await p.getByText("James Whitfield").first().click(); await p.waitForTimeout(1000); console.log("HASH", await p.evaluate(() => location.hash)); await shot("settlement-detail"); await shot("settlement-detail-full", true); });
await step("grat", async () => { const g = p.getByRole("button", { name: /173,928\.08/ }).or(p.getByText(/173,928\.08/)); await g.first().click(); await p.waitForTimeout(900); await shot("explain-drawer"); await info("dialog", "[role=dialog]"); const d = p.locator("[role=dialog]").first(); await d.evaluate((el) => { const s = [el, ...el.querySelectorAll("*")].find((x) => x.scrollHeight > x.clientHeight + 20 && /auto|scroll/.test(getComputedStyle(x).overflowY)); if (s) s.scrollTop = s.scrollHeight; }); await p.waitForTimeout(300); await shot("explain-drawer-bottom"); await p.keyboard.press("Escape"); await p.waitForTimeout(400); });
await step("parallel", async () => { await go("#/setup/migration/parallel"); await shot("parallel"); });
await step("leave", async () => { await role(/Employee/); await go("#/"); await shot("home-employee"); await p.getByRole("button", { name: /Request leave/ }).or(p.getByRole("link", { name: /Request leave/ })).first().click(); await p.waitForTimeout(900); console.log("HASH", await p.evaluate(() => location.hash)); await shot("leave-request-form"); await info("dialog", "[role=dialog]"); await p.getByRole("button", { name: /Send request/ }).click(); await p.waitForTimeout(500); await shot("leave-sent"); await p.waitForTimeout(1200); });
await step("book", async () => { await role(/Team manager/); await go("#/"); await shot("home-manager"); await p.getByRole("button", { name: /^Book/ }).first().click(); await p.waitForTimeout(500); await shot("manager-booked"); });
await b.close();
