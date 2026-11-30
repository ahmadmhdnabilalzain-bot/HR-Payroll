import { open } from "./lib.mjs";
const mode = process.argv[2] || "reduced";
const { browser, page, errors } = await open({ reduced: mode === "reduced" });
const probe = () => {
  const name = (el) => el ? (el.tagName + "." + String(el.className?.baseVal ?? el.className).split(" ")[0].slice(0, 34)) : "?";
  const an = document.getAnimations().map((a) => { const t = a.effect?.getComputedTiming?.() || {}; return { n: a.animationName || (a.transitionProperty ? "tr:" + a.transitionProperty : "waapi"), el: name(a.effect?.target) + (a.effect?.pseudoElement || ""), dur: +Number(t.duration).toFixed(2), delay: t.delay, iter: t.iterations, end: +Number(t.endTime).toFixed(2), st: a.playState }; });
  return an;
};
const scanCss = () => { const bad = {}; const name = (el) => el.tagName + "." + String(el.className?.baseVal ?? el.className).split(" ")[0].slice(0, 34);
  for (const el of document.querySelectorAll("*")) { for (const ps of [null, "::before", "::after"]) { const s = getComputedStyle(el, ps);
    const td = Math.max(...s.transitionDuration.split(",").map(parseFloat)), ad = Math.max(...s.animationDuration.split(",").map(parseFloat));
    const tdl = Math.max(...s.transitionDelay.split(",").map(parseFloat)), adl = Math.max(...s.animationDelay.split(",").map(parseFloat));
    if (td > 0.0011 || tdl > 0.0011) bad["transition " + td + "s delay " + tdl + " " + name(el) + (ps || "")] = 1;
    if ((ad > 0.0011 || adl > 0.0011) && s.animationName !== "none") bad["animation " + s.animationName + " " + ad + "s delay " + adl + " " + name(el) + (ps || "")] = 1; } }
  return Object.keys(bad).slice(0, 25); };
const offenders = {};
async function step(label, act, { settle = true } = {}) {
  await act();
  const seen = {}; let lastRun = 0; const t0 = Date.now();
  for (let i = 0; i < 40; i++) {
    const an = await page.evaluate(probe); const t = Date.now() - t0;
    for (const a of an) { if (a.st === "running" && Number.isFinite(a.end)) lastRun = t;
      if (a.end > 1.5 || !Number.isFinite(a.end)) { const k = `${a.n} @ ${a.el} dur=${a.dur} end=${a.end} iter=${a.iter}`; seen[k] = (seen[k] || 0) + (a.st === "running" ? 1 : 0); } }
    await page.waitForTimeout(40);
    if (!settle && i > 8) break;
  }
  const css = await page.evaluate(scanCss);
  offenders[label] = { anims: seen, css, settledAfterMs: lastRun };
  console.log("##", label, "| last running finite anim seen at ~", lastRun, "ms"); for (const [k, v] of Object.entries(seen)) console.log("   ANIM", k, "runningSamples", v); for (const c of css) console.log("   CSS", c);
}
const hash = (h) => () => page.evaluate((x) => { location.hash = x; }, h);
await step("Home load", async () => { await page.reload(); await page.waitForSelector("main h1"); });
await step("Home>People", () => page.locator("nav a[href='#/people']").first().click());
await step("tab Needs action", () => page.getByRole("tab", { name: /Needs action/ }).first().click());
await step("group tab Overview", () => page.locator("[data-vt='tabs'] a[href='#/people/team/overview']").click());
await step("org chart", hash("#/people/team/org"));
await step("People>Pay run", hash("#/pay-run/review"));
await step("Reports summary", hash("#/reports/summary"));
await step("Reports trend", hash("#/reports/trend"));
await step("crm", hash("#/crm"));
await step("crm pipeline", hash("#/crm/pipeline"));
await step("ledger journals", hash("#/ledger/journals"));
await step("insights", hash("#/insights"));
await step("time-off", hash("#/time-off"));
await step("Home", hash("#/home"));
await step("drawer open", () => page.getByRole("button", { name: /^Why this number/ }).first().click());
await step("drawer close", () => page.keyboard.press("Escape"));
await step("palette open", () => page.keyboard.press("Control+k"));
await step("palette type", () => page.keyboard.type("pay"));
await step("palette close", () => page.keyboard.press("Escape"));
await step("bell menu", () => page.getByRole("button", { name: /^Notifications/ }).click());
await page.keyboard.press("Escape");
await step("role menu open", () => page.getByRole("button", { name: /^Signed in as/ }).click());
await step("role switch GM", () => page.getByRole("menuitemradio", { name: /General manager/ }).first().click());
await step("fold rail", () => page.getByRole("button", { name: /Fold the rail/ }).click());
(await import("node:fs")).writeFileSync(new URL(`./anims-${mode}.json`, import.meta.url), JSON.stringify(offenders, null, 1));
console.log(errors); await browser.close();
