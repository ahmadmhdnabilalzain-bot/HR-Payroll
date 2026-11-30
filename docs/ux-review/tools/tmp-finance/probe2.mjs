import { createRequire } from "node:module";
import { readFileSync, writeFileSync } from "node:fs";
const require = createRequire(process.cwd() + "/");
const { chromium } = require("@playwright/test");
const state = JSON.parse(readFileSync("../../docs/ux-review/tools/state-signed.json", "utf8"));
const browser = await chromium.launch({ args: ["--disable-dev-shm-usage"] });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
await ctx.addInitScript(([st]) => { try { localStorage.setItem("opening", "seen");
  if (!sessionStorage.getItem("__ux_seeded")) { localStorage.setItem("signedIn", "gm");
    for (const [k, v] of Object.entries(st)) sessionStorage.setItem(k, v); sessionStorage.setItem("__ux_seeded", "1"); } } catch {} }, [state]);
const page = await ctx.newPage();
await page.goto("http://localhost:4317/"); await page.waitForSelector("main, h1");
const routes = ["#/ledger/journals","#/ledger/trial","#/books/statements","#/payables/bills","#/payables/bills/bill-s1","#/budgets/plan","#/budgets/actual","#/assets/register","#/assets/report","#/taxreturns/vat","#/taxreturns/ct","#/einvoice","#/accountant","#/billing","#/ledger/matrix","#/ledger/periods","#/pay-run/recon","#/gratacc","#/entities"];
const out = {};
for (const h of routes) {
  await page.evaluate((x) => { location.hash = x; }, h); await page.waitForTimeout(800);
  out[h] = await page.evaluate(() => {
    const S = (el, keys) => { const s = getComputedStyle(el), o = {}; for (const k of keys) o[k] = s[k]; return o; };
    const cls = (el) => el.tagName.toLowerCase() + "." + String(el.className).split(/\s+/).slice(0, 2).join(".");
    const r = {};
    const strip = document.querySelector("ul[class*=_tabs_zx20y]");
    if (strip) { const items = [...strip.querySelectorAll("a,button")]; const act = items.find((a) => a.getAttribute("aria-current") || a.getAttribute("aria-selected") === "true");
      r.strip = { n: items.length, scrollW: strip.scrollWidth, clientW: strip.clientWidth, scrollLeft: strip.scrollLeft, active: act ? act.innerText : null, activeIdx: act ? items.indexOf(act) : -1, activeLeft: act ? Math.round(act.getBoundingClientRect().left) : null, activeStyle: act ? S(act, ["backgroundColor", "fontWeight", "borderRadius", "color"]) : null, item: S(items[0], ["fontSize", "fontWeight", "height", "paddingLeft", "color"]) }; }
    const main = document.querySelector("main");
    const h1 = main.querySelector("h1");
    // elements between: sub nav pills / tabs
    const navs = [...main.querySelectorAll("nav, [role=tablist], [role=radiogroup], [role=group]")].filter((n) => n.getBoundingClientRect().width > 0);
    r.navs = navs.slice(0, 5).map((n) => { const it = n.querySelector("a,button,[role=tab],label"); const cur = n.querySelector("[aria-current],[aria-selected=true],[aria-pressed=true],[aria-checked=true]");
      return { nav: cls(n), role: n.getAttribute("role"), label: n.getAttribute("aria-label"), top: Math.round(n.getBoundingClientRect().top), n: n.querySelectorAll("a,button,[role=tab]").length, item: it ? { c: cls(it), ...S(it, ["fontSize", "fontWeight", "height", "borderRadius", "borderTopWidth", "paddingLeft", "backgroundColor", "textDecorationLine"]) } : null, cur: cur ? { t: cur.innerText.slice(0, 20), ...S(cur, ["backgroundColor", "color", "borderRadius", "borderBottomWidth", "fontWeight"]) } : null }; });
    // header: sub text, status mark
    if (h1) { const hdr = h1.parentElement; const sib = [...hdr.querySelectorAll("*")].find((e) => e !== h1 && e.children.length <= 2 && e.innerText && e.innerText.length < 40 && e.getBoundingClientRect().left > h1.getBoundingClientRect().right - 2);
      r.h1 = { top: Math.round(h1.getBoundingClientRect().top), status: sib ? { c: cls(sib), t: sib.innerText, ...S(sib, ["fontSize", "color", "backgroundColor", "borderRadius", "paddingLeft"]) } : null }; }
    r.tables = [...main.querySelectorAll("table")].slice(0, 3).map((t) => { const th = t.querySelector("th"); const row = t.querySelector("tbody tr"); const tds = row ? [...row.children] : [];
      const num = tds.filter((td) => /\d[\d,]*\.\d\d|^\s*[\d.]+%?\s*$/.test(td.innerText));
      return { c: cls(t), th: th ? S(th, ["fontSize", "fontWeight", "color", "backgroundColor", "paddingTop", "paddingLeft", "textTransform", "borderBottomWidth"]) : null, rowH: row ? Math.round(row.getBoundingClientRect().height) : null, td: tds[0] ? S(tds[0], ["fontSize", "paddingTop", "paddingLeft", "borderBottomWidth", "borderBottomColor"]) : null,
        nums: num.map((td) => ({ t: td.innerText.replace(/\n/g, " ").slice(0, 28), align: getComputedStyle(td).textAlign, fvn: getComputedStyle(td.querySelector("span[class*=money] ,span") || td).fontVariantNumeric, fs: getComputedStyle(td.querySelector("span[class*=settled]") || td).fontSize })), heads: [...t.querySelectorAll("thead th")].map((x) => x.innerText + ":" + getComputedStyle(x).textAlign).join(" | "), tfoot: !!t.querySelector("tfoot"), wrapRadius: getComputedStyle(t.parentElement).borderRadius + "/" + getComputedStyle(t.parentElement.parentElement).borderRadius, wrapBg: getComputedStyle(t.parentElement).backgroundColor }; });
    r.btns = [...main.querySelectorAll("button, a[class*=btn], a[class*=Btn]")].filter((b) => { const q = b.getBoundingClientRect(); return q.width > 0 && q.top < 400; }).slice(0, 10).map((b) => ({ t: (b.innerText || "").replace(/\n/g, " ").slice(0, 22), c: cls(b), ...S(b, ["height", "fontSize", "fontWeight", "borderRadius", "backgroundColor", "borderTopColor", "borderTopStyle", "textDecorationLine", "paddingLeft"]) }));
    r.chips = [...main.querySelectorAll("[class*=chip],[class*=Chip],[class*=badge],[class*=Badge],[class*=pill],[class*=Pill],[class*=status],[class*=Status],[class*=state],[class*=State],[class*=tag]")].filter((e) => e.children.length <= 2 && e.innerText && e.innerText.length < 30 && e.getBoundingClientRect().width > 0).slice(0, 40).map((e) => cls(e) + "|" + e.innerText.replace(/\n/g, " ") + "|" + JSON.stringify(S(e, ["fontSize", "fontWeight", "height", "borderRadius", "backgroundColor", "color", "borderTopWidth", "borderTopStyle", "paddingLeft"]))).filter((v, i, a) => a.findIndex((x) => x.split("|")[0] === v.split("|")[0]) === i).slice(0, 6);
    r.mainPad = S(main, ["paddingLeft", "paddingTop", "maxWidth"]);
    const inner = main.firstElementChild; r.inner = inner ? { c: cls(inner), ...S(inner, ["paddingLeft", "paddingTop", "maxWidth", "width"]) } : null;
    r.crumb = !!main.querySelector("nav[aria-label*=readcrumb], [class*=crumb]") || !!document.querySelector("[class*=crumb]");
    r.h2 = [...main.querySelectorAll("h2")].slice(0, 2).map((e) => S(e, ["fontSize", "fontWeight", "marginBottom"]));
    r.links = [...main.querySelectorAll("a")].filter((a) => a.getBoundingClientRect().width > 0).slice(0, 40).map((a) => getComputedStyle(a).textDecorationLine + "/" + getComputedStyle(a).fontSize + "/" + getComputedStyle(a).fontWeight).filter((v, i, a) => a.indexOf(v) === i);
    return r;
  });
}
writeFileSync("../../docs/ux-review/tools/metrics/finance-probe2.json", JSON.stringify(out, null, 1));
await browser.close();
