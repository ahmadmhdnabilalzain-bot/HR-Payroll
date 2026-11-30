import { open } from "./lib.mjs";
const { browser, page } = await open();
await page.evaluate(() => { window.__log = []; const t0 = performance.now(); const orig = Element.prototype.animate;
  Element.prototype.animate = function (k, o) { window.__log.push({ t: Math.round(performance.now() - window.__t0), el: this.tagName + "." + String(this.className.baseVal ?? this.className).slice(0, 40), k: JSON.stringify(k).slice(0, 120), o: JSON.stringify(o).slice(0, 140) }); return orig.call(this, k, o); };
  addEventListener("click", () => { window.__t0 = performance.now(); window.__log.length = 0; }, true); window.__t0 = t0; });
for (const href of ["#/people", "#/pay-run/review", "#/reports/summary", "#/home"]) {
  await page.locator(`nav a[href='${href}']`).first().click(); await page.waitForTimeout(60);
  const mid = await page.evaluate(() => ({ main: [...document.querySelector("main").children].map((c) => c.tagName + "." + String(c.className).slice(0, 30) + " vt=" + c.dataset.vt + " op=" + getComputedStyle(c).opacity),
    anims: document.getAnimations().filter((a) => a.playState === "running").map((a) => (a.animationName || a.transitionProperty || "waapi") + " " + (a.effect.target?.tagName) + "." + String(a.effect.target?.className?.baseVal ?? a.effect.target?.className).slice(0, 30) + " " + JSON.stringify(a.effect.getTiming().duration) + " d" + a.effect.getTiming().delay).slice(0, 30) }));
  await page.waitForTimeout(900);
  console.log(href, JSON.stringify(mid, null, 0)); console.log(JSON.stringify(await page.evaluate(() => window.__log.slice(0, 30))));
}
await browser.close();
