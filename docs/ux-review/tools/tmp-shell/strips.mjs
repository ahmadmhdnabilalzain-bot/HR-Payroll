import { chromium, open, go, shot } from "./lib.mjs";
import { writeFileSync } from "node:fs";
const R = ["#/ledger/journals", "#/crm", "#/purchase/orders", "#/stock/items", "#/reports/variance", "#/pay-run/pay", "#/people"];
const SHOOT = { desktop: ["#/crm", "#/ledger/journals", "#/stock/items", "#/pay-run/pay"], laptop: ["#/purchase/orders", "#/crm"], phone: ["#/crm", "#/ledger/journals", "#/people"] };
const browser = await chromium.launch({ args: ["--disable-dev-shm-usage"] });
const out = [];
for (const vp of ["desktop", "laptop", "phone"]) {
  const { ctx, page } = await open(browser, { role: "hr", vp });
  for (const r of R) {
    await go(page, r, 900);
    const m = await page.evaluate(() => {
      const res = { strips: [] };
      const seen = new Set();
      const cands = [...document.querySelectorAll('nav[data-vt="tabs"] ul, [role="tablist"], header ul, main ul, main nav, nav ul, main div')];
      for (const el of cands) {
        const s = getComputedStyle(el); const r = el.getBoundingClientRect();
        if (r.width < 100 || r.height < 20 || r.height > 70 || r.top > 520 || r.top < 80) continue;
        const kids = [...el.querySelectorAll(':scope > li > a, :scope > li > button, :scope > a, :scope > button, :scope > [role="tab"], :scope > li [role="tab"], :scope > div > a[role], :scope > div > button[role="tab"]')];
        if (kids.length < 2) continue;
        if (s.display !== "flex" && s.display !== "inline-flex" && s.display !== "grid") continue;
        if ([...seen].some((x) => x.contains(el) || el.contains(x))) continue;
        seen.add(el);
        const vis = kids.filter((k) => { const b = k.getBoundingClientRect(); return b.left >= r.left - 1 && b.right <= r.left + el.clientWidth + 1; }).length;
        const after = getComputedStyle(el, "::after"), pa = getComputedStyle(el.parentElement, "::after");
        res.strips.push({ el: el.tagName.toLowerCase() + "." + String(el.className).split(" ")[0], inGroupNav: !!el.closest('nav[data-vt="tabs"]'), role: el.getAttribute("role"),
          top: Math.round(r.top), h: Math.round(r.height), tabs: kids.length, fullyVisible: vis, scrollW: el.scrollWidth, clientW: el.clientWidth, overflowX: s.overflowX,
          mask: s.maskImage !== "none" ? s.maskImage.slice(0, 40) : (s.webkitMaskImage && s.webkitMaskImage !== "none" ? "webkit" : "none"),
          fadeAfter: after.content !== "none" && after.backgroundImage !== "none" ? "self" : (pa.content !== "none" && pa.backgroundImage !== "none" ? "parent" : "none"),
          scrollbar: s.scrollbarWidth, tabH: Math.round(kids[0].getBoundingClientRect().height), tabFont: getComputedStyle(kids[0]).fontSize,
          current: (kids.find((k) => k.getAttribute("aria-current") || k.getAttribute("aria-selected") === "true" || k.getAttribute("aria-pressed") === "true")?.innerText || "").trim().slice(0, 30),
          labels: kids.map((k) => k.innerText.trim().replace(/\n.*/s, "").slice(0, 22)).join(" | ").slice(0, 600) });
      }
      const crumb = document.querySelector('main nav[aria-label*="readcrumb" i], main [class*="crumb"]');
      res.crumb = crumb ? crumb.innerText.replace(/\n/g, " ").slice(0, 80) : null;
      const h1 = document.querySelector("main h1"); res.h1 = h1?.innerText.trim().slice(0, 50); res.h1top = h1 ? Math.round(h1.getBoundingClientRect().top) : null;
      res.arrows = document.querySelectorAll('nav[data-vt="tabs"] button').length;
      return res;
    });
    out.push({ vp, route: r, ...m });
    console.log(`\n${vp} ${r} h1="${m.h1}"@${m.h1top} crumb=${m.crumb} arrowsInGroupNav=${m.arrows}`);
    for (const s of m.strips) console.log(`  ${s.el}${s.inGroupNav ? " [GROUP]" : ""} y=${s.top} h=${s.h} tabs=${s.tabs} visible=${s.fullyVisible} scroll=${s.scrollW}/${s.clientW} ovf=${s.overflowX} mask=${s.mask} fade=${s.fadeAfter} sb=${s.scrollbar} tabH=${s.tabH} font=${s.tabFont} cur="${s.current}"`);
    if (SHOOT[vp].includes(r)) await shot(page, `strip-${r.replace(/^#\//, "").replace(/\//g, "-")}--hr-${vp}`);
  }
  await ctx.close();
}
writeFileSync("../../docs/ux-review/tools/tmp-shell/strips.json", JSON.stringify(out, null, 1));
await browser.close();
