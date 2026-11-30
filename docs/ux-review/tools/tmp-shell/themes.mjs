import { chromium, open, go, shot } from "./lib.mjs";
import { createRequire } from "node:module";
import { writeFileSync } from "node:fs";
const require = createRequire(process.cwd() + "/");
const AxeBuilder = require("@axe-core/playwright").default;
const browser = await chromium.launch({ args: ["--disable-dev-shm-usage"] });
const log = (...a) => console.log(...a);
for (const theme of ["dark", "sunlit", "oled"]) {
  const { ctx, page } = await open(browser, { role: "hr", prefs: { lang: "en", theme } });
  log(theme, await page.evaluate(() => { const cs = getComputedStyle(document.documentElement); const b = getComputedStyle(document.body); return { attr: document.documentElement.dataset.theme, bg: b.backgroundColor, color: b.color, accent: cs.getPropertyValue("--color-accent"), surface: cs.getPropertyValue("--color-surface"), muted: cs.getPropertyValue("--color-text-muted"), border: cs.getPropertyValue("--color-border") }; }));
  await shot(page, `home--hr-desktop-${theme}`);
  await go(page, "#/people", 1000);
  await shot(page, `people--hr-desktop-${theme}`);
  await ctx.close();
}
for (const vp of ["desktop", "phone"]) {
  const { ctx, page } = await open(browser, { role: "hr", vp, prefs: { lang: "ar", theme: "light" } });
  log("ar", vp, await page.evaluate(() => ({ dir: document.documentElement.dir, lang: document.documentElement.lang, font: getComputedStyle(document.body).fontFamily.slice(0, 60), overflow: document.documentElement.scrollWidth - innerWidth, railSide: document.querySelector("aside") ? Math.round(document.querySelector("aside").getBoundingClientRect().left) : null })));
  await shot(page, `home-ar--hr-${vp}`);
  await go(page, "#/people", 1000);
  log("ar people", vp, await page.evaluate(() => ({ overflow: document.documentElement.scrollWidth - innerWidth, thAlign: document.querySelector("main th") && getComputedStyle(document.querySelector("main th")).textAlign, latin: (document.querySelector("main").innerText.match(/[A-Za-z]{4,}[A-Za-z ]*/g) || []).slice(0, 12) })));
  await shot(page, `people-ar--hr-${vp}`);
  await ctx.close();
}
const axeOut = {};
for (const theme of ["light", "dark"]) {
  const { ctx, page } = await open(browser, { role: "hr", prefs: { lang: "en", theme } });
  for (const r of ["#/", "#/people", "#/crm", "#/ledger/journals"]) {
    await go(page, r, 1200);
    const res = await new AxeBuilder({ page }).withRules(["color-contrast"]).analyze();
    const nodes = res.violations.flatMap((v) => v.nodes);
    const rows = nodes.map((n) => { const d = n.any[0]?.data || {}; return { ratio: d.contrastRatio, fg: d.fgColor, bg: d.bgColor, size: d.fontSize, need: d.expectedContrastRatio, target: String(n.target[0]).slice(0, 70), html: n.html.replace(/\s+/g, " ").slice(0, 90) }; }).sort((a, b) => a.ratio - b.ratio);
    const inc = res.incomplete.flatMap((v) => v.nodes).length;
    axeOut[`${theme} ${r}`] = { count: rows.length, incomplete: inc, rows };
    const uniq = {}; for (const x of rows) { const k = `${x.fg} on ${x.bg}`; uniq[k] = uniq[k] || { ...x, n: 0 }; uniq[k].n++; }
    log(`AXE ${theme} ${r}: ${rows.length} violations (${inc} incomplete)`);
    for (const u of Object.values(uniq).slice(0, 6)) log(`   ${u.ratio} (need ${u.need}) ${u.fg} on ${u.bg} ${u.size} x${u.n} | ${u.html}`);
  }
  await ctx.close();
}
writeFileSync("../../docs/ux-review/tools/tmp-shell/axe.json", JSON.stringify(axeOut, null, 1));
await browser.close();
