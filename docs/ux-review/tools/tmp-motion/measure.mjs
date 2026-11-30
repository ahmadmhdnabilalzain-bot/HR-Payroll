import { open } from "./lib.mjs";
import { readFileSync, writeFileSync } from "node:fs";
const REC = readFileSync(new URL("./rec.js", import.meta.url), "utf8");
const reduced = process.argv.includes("--reduced");
const { browser, page, errors } = await open({ init: REC, reduced });
const out = [];
if (process.argv.includes("--cpu4")) { const c = await page.context().newCDPSession(page); await c.send("Emulation.setCPUThrottlingRate", { rate: 4 }); }
function summarize(label, res, before) {
  const f = res.frames.filter((x) => x.t <= 600);
  const d = f.slice(1).map((x) => x.d);
  const changed = res.frames.find((x) => x.txt !== before && x.txt);
  const readable = res.frames.find((x) => (before === undefined || x.txt !== before) && x.txt && x.op >= 0.9);
  let stable = 0; const L = res.frames[res.frames.length - 1];
  for (let i = res.frames.length - 1; i >= 0; i--) { const x = res.frames[i]; if (x.txt !== L.txt || x.y !== L.y || x.x !== L.x || Math.abs(x.op - L.op) > 0.02) { stable = res.frames[i + 1]?.t ?? x.t; break; } }
  const railT = res.frames.find((x) => x.rail !== res.frames[0].rail);
  const s = { label, frames: f.length, first: f[0]?.t, max: Math.max(...d), over32: d.filter((x) => x > 32).length, over50: d.filter((x) => x > 50).length,
    newAt: changed?.t ?? null, readableAt: readable?.t ?? null, stableAt: stable, minOp: Math.min(...res.frames.map((x) => x.op ?? 1)),
    opTrace: res.frames.filter((x, i) => i % 2 === 0).slice(0, 14).map((x) => `${Math.round(x.t)}:${x.op}`).join(" "),
    yTrace: [...new Set(res.frames.map((x) => x.y))].join(">"), railAt: railT?.t ?? null, rail: `${res.frames[0].rail}>${L.rail}`,
    cls: +res.cls.filter((c) => !c.inp || true).reduce((a, c) => a + c.v, 0).toFixed(4), clsN: res.cls.length, clsSrc: res.cls.slice(0, 3).map((c) => `${c.t}ms ${c.v.toFixed(4)} ${c.src.join(";")}`),
    longtasks: res.lt, animsMax: Math.max(...res.frames.map((x) => x.an)) };
  out.push(s); console.log(JSON.stringify(s));
}
async function run(label, act, watch = "main h1", ms = 700) {
  const before = await page.evaluate((w) => { const e = document.querySelector(w); return e ? (e.innerText || "").slice(0, 30) : null; }, watch);
  await page.evaluate(([w, m]) => window.__arm(w, m), [watch, ms]);
  await act();
  await page.waitForFunction(() => window.__res !== null, null, { timeout: 8000 });
  const res = await page.evaluate(() => window.__res);
  summarize(label, res, before);
  await page.waitForTimeout(500);
}
const hashNav = (h) => async () => { await page.evaluate((x) => { removeEventListener; window.__start("main h1", 700); location.hash = x; }, h); };
const rail = (href) => () => page.locator(`nav a[href='${href}']`).first().click();
for (let pass = 0; pass < 2; pass++) {
  await run(`route Home>People (pass ${pass})`, rail("#/people"));
  await run(`route People>Pay run (pass ${pass})`, rail("#/pay-run/review"));
  await run(`route Pay run>Reports (pass ${pass})`, async () => { const l = page.locator("nav a[href='#/reports/summary']").first(); if (await l.count() && await l.isVisible()) await l.click(); else await hashNav("#/reports/summary")(); });
  await run(`route Reports>#/crm (pass ${pass})`, hashNav("#/crm"));
  await run(`route crm>#/ledger/journals (pass ${pass})`, hashNav("#/ledger/journals"));
  await run(`route journals>Home (pass ${pass})`, rail("#/home"));
}
// drawer
const why = page.getByRole("button", { name: /^Why this number/ }).first();
await run("drawer open (Why this number)", () => why.click(), "dialog[open] h2, dialog[open]", 700);
await page.waitForTimeout(400);
await run("drawer close (Esc)", () => page.keyboard.press("Escape"), "main h1", 700);
// palette
await run("palette open (Ctrl+K)", () => page.keyboard.press("Control+k"), "[role=dialog] input, dialog[open] input, [role=combobox]", 700);
await page.waitForTimeout(300);
await run("palette close (Esc)", () => page.keyboard.press("Escape"), "main h1", 700);
await run("palette open 2nd (Ctrl+K)", () => page.keyboard.press("Control+k"), "[role=dialog] input, dialog[open] input, [role=combobox]", 700);
await page.waitForTimeout(300); await page.keyboard.press("Escape"); await page.waitForTimeout(500);
// tabs
await page.evaluate(() => { location.hash = "#/people"; }); await page.waitForTimeout(1200);
await run("tab switch (People: Needs action)", () => page.getByRole("tab", { name: /Needs action/ }).first().click(), "main [role=tab][aria-selected=true]", 700);
await run("group tab (People > Overview)", () => page.locator("[data-vt='tabs'] a[href='#/people/team/overview']").click(), "main h1", 700);
await run("group tab (Overview > Positions)", () => page.locator("[data-vt='tabs'] a[href='#/people/team/positions']").click(), "main h1", 700);
// toast
await page.evaluate(() => { location.hash = "#/home"; }); await page.waitForTimeout(1200);
const appr = page.getByRole("button", { name: /^Approve/ }).first();
if (await appr.count()) { await appr.scrollIntoViewIfNeeded(); await page.waitForTimeout(300);
  await run("toast (approve on Home)", () => appr.click(), "[role=status] > *", 900); } else console.log("no Approve button on home");
// role switch
await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(700);
await page.getByRole("button", { name: /^Signed in as/ }).click(); await page.waitForTimeout(400);
const items = await page.getByRole("menuitemradio").allInnerTexts(); console.log("roles:", items.map((x) => x.replace(/\s+/g, " ").slice(0, 40)));
await run("role switch (HR > General manager)", () => page.getByRole("menuitemradio", { name: /General manager|Khalid/ }).first().click(), "main h1", 900);
writeFileSync(new URL(`./measure${reduced ? "-reduced" : ""}${process.argv.includes("--cpu4") ? "-cpu4" : ""}.json`, import.meta.url), JSON.stringify(out, null, 1));
console.log("errors", errors);
await browser.close();
