import { open } from "./lib.mjs";
import { readFileSync } from "node:fs";
const REC = readFileSync(new URL("./rec.js", import.meta.url), "utf8");
const OUT = "../../docs/ux-review/shots/motion";
const mode = process.argv[2] || "normal";
const { browser, ctx, page } = await open({ init: REC, reduced: mode === "reduced" });
const cdp = await ctx.newCDPSession(page);
let frames = [];
cdp.on("Page.screencastFrame", (f) => { frames.push({ ts: f.metadata.timestamp * 1000, data: f.data }); cdp.send("Page.screencastFrameAck", { sessionId: f.sessionId }).catch(() => {}); });
await page.evaluate(() => { const on = () => { window.__clickAt = Date.now(); }; addEventListener("click", on, true); addEventListener("keydown", on, true); });
const OFFS = [0, 60, 120, 200, 350];
async function film(name, title, act, offs = OFFS) {
  frames = [];
  await cdp.send("Page.startScreencast", { format: "jpeg", quality: 70, maxWidth: 1440, maxHeight: 900, everyNthFrame: 1 });
  await page.waitForTimeout(250);
  await page.evaluate(() => { window.__clickAt = 0; });
  const r = await act();
  await page.waitForTimeout(Math.max(...offs) + 450);
  await cdp.send("Page.stopScreencast");
  const t0 = typeof r === "number" ? r : await page.evaluate(() => window.__clickAt);
  const rel = frames.map((f) => ({ t: Math.round(f.ts - t0), data: f.data }));
  const picks = offs.map((o) => { let best = rel[0]; for (const f of rel) if (f.t <= o + 10) best = f; return { want: o, got: best.t, data: best.data }; });
  console.log(name, "frames", rel.length, "times", rel.map((f) => f.t).filter((t) => t > -50 && t < 800).join(","), "picks", picks.map((p) => p.got).join(","));
  const sheet = await ctx.newPage(); await sheet.setViewportSize({ width: 2160, height: 968 });
  await sheet.setContent(`<body style="margin:0;background:#111;font:15px system-ui;color:#fff"><div style="padding:6px 10px">${title} (${mode}; label = ms after trigger, in brackets the time of the frame actually on screen)</div><div style="display:grid;grid-template-columns:repeat(3,720px);gap:0">${picks.map((p) => `<div style="position:relative"><img src="data:image/jpeg;base64,${p.data}" style="width:720px;height:450px;display:block"><b style="position:absolute;left:4px;top:4px;background:#d00;padding:2px 6px">${p.want} ms [${p.got}]</b></div>`).join("")}</div></body>`);
  await sheet.waitForTimeout(150);
  await sheet.screenshot({ path: `${OUT}/${name}.jpg`, type: "jpeg", quality: 55 });
  await sheet.close(); await page.bringToFront();
}
const hash = (h) => () => page.evaluate((x) => { const t = Date.now(); location.hash = x; return t; }, h);
if (mode === "normal") {
  await film("film-route-home-people", "Route Home > People (rail click, first visit)", () => page.locator("nav a[href='#/people']").first().click());
  await film("film-route-people-payrun", "Route People > Pay run (rail click, first visit)", () => page.locator("nav a[href='#/pay-run/review']").first().click());
  await page.evaluate(() => { location.hash = "#/reports/summary"; }); await page.waitForTimeout(1200);
  await page.evaluate(() => { location.hash = "#/crm"; }); await page.waitForTimeout(1200);
  await film("film-route-crm-journals-cold", "Route #/crm > #/ledger/journals (first visit, chunk not loaded)", hash("#/ledger/journals"));
  await film("film-route-journals-home", "Route Journals > Home (rail click)", () => page.locator("nav a[href='#/home']").first().click(), [0, 60, 120, 200, 350, 700]);
  await page.waitForTimeout(800);
  await film("film-drawer-open", "Drawer open: Why this number (Home)", () => page.getByRole("button", { name: /^Why this number/ }).first().click());
  await film("film-drawer-close", "Drawer close (Esc)", () => page.keyboard.press("Escape"));
  await film("film-palette-open", "Command palette open (Ctrl+K, first open)", () => page.keyboard.press("Control+k"));
  await film("film-palette-close", "Command palette close (Esc)", () => page.keyboard.press("Escape"));
  await page.getByRole("button", { name: /^Signed in as/ }).click(); await page.waitForTimeout(500);
  await film("film-role-switch", "Role switch HR > General manager", () => page.getByRole("menuitemradio", { name: /General manager/ }).first().click(), [0, 60, 120, 200, 350, 700]);
}
await browser.close();
