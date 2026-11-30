import { open } from "./lib.mjs";
const { browser, page } = await open();
const routes = process.argv[2].split(",");
const PROPS = ["backgroundColor", "color", "borderTopColor", "boxShadow", "transform", "textDecorationLine", "opacity"];
for (const h of routes) {
  const t0 = Date.now(); await page.evaluate((x) => { location.hash = x; }, h);
  let skel = [], h1At = null; for (let i = 0; i < 60; i++) { const s = await page.evaluate(() => ({ sk: document.querySelectorAll("main [class*='bone']").length, h1: !!document.querySelector("main h1") })); const t = Date.now() - t0; if (s.sk) skel.push(t); if (s.h1 && h1At === null) h1At = t; if (t > 1400) break; await page.waitForTimeout(25); }
  await page.waitForTimeout(400);
  const targets = await page.evaluate(() => { document.querySelectorAll("[data-hov]").forEach((e) => e.removeAttribute("data-hov"));
    const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 20 && r.height > 12 && r.top > 100 && r.bottom < innerHeight - 10 && r.left > 225 && !e.closest("[data-vt]") && !e.hasAttribute("data-hov"); };
    const all = (sel) => [...document.querySelectorAll(sel)].filter(vis);
    const pick = (els, kind) => { const e = els[0]; if (!e) return null; e.setAttribute("data-hov", kind); return kind; };
    return [pick(all("main button:not([disabled])").filter((b) => !b.getAttribute("aria-haspopup") && b.innerText.trim().length > 1 && !b.matches("[role=tab]")), "button"), pick(all("main tbody tr"), "tr"),
      pick(all("main a[href]").filter((a) => a.getBoundingClientRect().height >= 40), "rowlink/card"), pick(all("main a[href]").filter((a) => a.getBoundingClientRect().height < 40), "textlink"),
      pick(all("main [role=tab]:not([aria-selected=true]), main [aria-pressed=false]"), "tab/seg")].filter(Boolean); });
  const line = [];
  for (const k of targets) { try { const loc = page.locator(`[data-hov='${k}']`).first();
    const read = () => loc.evaluate((e, P) => { const s = getComputedStyle(e); const o = {}; for (const p of P) o[p] = s[p]; o.td = s.transitionDuration; o.tp = s.transitionProperty; o.tf = s.transitionTimingFunction; o.cls = e.tagName.toLowerCase() + "." + String(e.className).split(" ")[0].slice(0, 26); o.h = Math.round(e.getBoundingClientRect().height); o.cur = s.cursor; return o; }, PROPS, { timeout: 2000 });
    await page.mouse.move(5, 5); await page.waitForTimeout(200); const a = await read(); await loc.hover({ timeout: 2000, force: true }); await page.waitForTimeout(350); const b = await read();
    const diff = PROPS.filter((p) => a[p] !== b[p]);
    line.push(`   ${k.padEnd(12)} ${a.cls.padEnd(34)} h${String(a.h).padEnd(3)} cursor:${b.cur.padEnd(7)} hover:[${diff.join(",") || "NONE"}] transition:${a.td.split(",")[0]} ${a.tp.replace(/\s/g, "").slice(0, 40)} ${a.tf.split("),")[0].replace(/\s/g, "").slice(0, 30)}`); } catch (e) { line.push(`   ${k} (skipped: ${String(e).slice(0, 50)})`); } }
  await page.mouse.move(5, 5);
  console.log(`## ${h}: h1 at ~${h1At}ms; skeleton seen ${skel.length ? skel[0] + "-" + skel[skel.length - 1] + "ms" : "never"}`); console.log(line.join("\n"));
}
await browser.close();
