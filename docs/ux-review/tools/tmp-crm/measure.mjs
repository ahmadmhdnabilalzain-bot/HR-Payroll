import { open, go } from "./lib.mjs";
import { writeFileSync } from "node:fs";
const W = Number(process.argv[2] || 1440), H = Number(process.argv[3] || 900);
const { browser, page } = await open(W, H, "hr", W < 500);
const res = {};
const M = () => {
  const cs = (el, keys) => { const s = getComputedStyle(el), o = {}; for (const k of keys) o[k] = s[k]; return o; };
  const rc = (el) => { const r = el.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y + scrollY), w: Math.round(r.width), h: Math.round(r.height) }; };
  const T = ["fontSize", "fontWeight", "lineHeight", "color", "textDecorationLine"];
  const B = ["paddingTop", "paddingRight", "paddingBottom", "paddingLeft", "borderTopWidth", "borderTopColor", "borderTopStyle", "borderRadius", "backgroundColor", "boxShadow", "minHeight", "gap", "display", "gridTemplateColumns"];
  const main = document.querySelector("main");
  const out = { hash: location.hash, vw: innerWidth };
  const h1 = main.querySelector("h1");
  if (h1) { out.h1 = { ...rc(h1), ...cs(h1, T), text: h1.innerText };
    const head = h1.closest("header") || h1.parentElement; out.head = { ...rc(head), cls: head.className, ...cs(head, B), text: head.innerText.replace(/\n/g, " | ").slice(0, 120) }; }
  const crumbs = document.querySelector("nav[aria-label*=readcrumb i], [class*=crumb]");
  out.crumbs = crumbs ? { ...rc(crumbs), text: crumbs.innerText.replace(/\n/g, " ") } : null;
  // strips of links
  out.navs = [...document.querySelectorAll("main nav, main [role=tablist], nav ul[class*=tabs], [class*=docTabs], [role=tablist]")].map((n) => {
    const items = [...n.querySelectorAll("a, button, [role=tab]")];
    const cur = items.find((a) => a.getAttribute("aria-current") || a.getAttribute("aria-selected") === "true" || a.getAttribute("aria-pressed") === "true") || items[0];
    const oth = items.find((a) => a !== cur);
    return { tag: n.tagName, cls: String(n.className).slice(0, 40), label: n.getAttribute("aria-label"), ...rc(n), scrollW: n.scrollWidth, clientW: n.clientWidth, n: items.length,
      items: items.map((a) => a.innerText.trim()).join(" · ").slice(0, 300),
      cur: cur && { text: cur.innerText.trim(), ...rc(cur), ...cs(cur, [...T, ...B.slice(0, 9)]) },
      other: oth && { text: oth.innerText.trim(), ...rc(oth), ...cs(oth, [...T, ...B.slice(0, 9)]) } };
  });
  // bordered boxes
  out.boxes = [...main.querySelectorAll("li, article, section, div")].filter((el) => {
    const s = getComputedStyle(el); const r = el.getBoundingClientRect();
    return r.width > 150 && r.height > 50 && s.borderTopWidth !== "0px" && s.borderTopLeftRadius !== "0px"; }).slice(0, 40).map((el) => {
    const kids = [...el.children].slice(0, 6).map((k) => { const leaf = k.querySelector("a, strong, b") || k; return { tag: k.tagName, cls: String(k.className).slice(0, 28), text: k.innerText.replace(/\n/g, " ").slice(0, 50),
      top: Math.round(k.getBoundingClientRect().top - el.getBoundingClientRect().top), h: Math.round(k.getBoundingClientRect().height), ...cs(k, T),
      inner: [...k.querySelectorAll("*")].filter((x) => x.children.length === 0 && x.innerText && getComputedStyle(x).position !== "absolute").slice(0, 4).map((x) => x.innerText.slice(0, 14) + "@" + getComputedStyle(x).fontSize + "/" + getComputedStyle(x).fontWeight).join(" ") }; });
    return { tag: el.tagName, cls: String(el.className).slice(0, 40), ...rc(el), ...cs(el, B), kids }; });
  const grid = main.querySelector("ul[class*=tiles], [class*=tiles], [class*=board]");
  if (grid) out.grid = { cls: String(grid.className), ...rc(grid), scrollW: grid.scrollWidth, clientW: grid.clientWidth, ...cs(grid, ["display", "gridTemplateColumns", "gap", "overflowX", "gridAutoFlow", "gridAutoColumns", "scrollSnapType"]) };
  out.heads = [...main.querySelectorAll("h2, h3")].slice(0, 12).map((h) => ({ tag: h.tagName, text: h.innerText.slice(0, 40), ...rc(h), ...cs(h, T) }));
  const th = main.querySelector("th"), td = main.querySelector("tbody td"), tbl = main.querySelector("table");
  if (tbl) out.table = { ...rc(tbl), wrap: String(tbl.parentElement.className).slice(0, 40), th: { ...cs(th, [...T, "textTransform", "letterSpacing", "paddingTop", "paddingLeft", "backgroundColor", "borderBottomWidth", "borderBottomColor"]), h: Math.round(th.getBoundingClientRect().height) },
    td: td && { ...cs(td, [...T, "paddingTop", "paddingLeft", "borderBottomColor"]), h: Math.round(td.getBoundingClientRect().height) } };
  out.btns = [...main.querySelectorAll("button, a[class*=btn], select")].filter((b) => b.getBoundingClientRect().width > 0).slice(0, 14).map((b) => ({ text: (b.innerText || b.value || "").trim().slice(0, 24), cls: String(b.className).slice(0, 36), ...rc(b), ...cs(b, ["fontSize", "fontWeight", "borderRadius", "backgroundColor", "color", "borderTopWidth", "borderTopColor", "paddingLeft"]) }));
  out.pills = [...main.querySelectorAll("[class*=pill], [class*=chip], [class*=status], [class*=badge], [class*=tag]")].filter((b) => b.getBoundingClientRect().width > 0 && b.children.length < 3).slice(0, 8).map((b) => ({ text: b.innerText.trim().slice(0, 24), cls: String(b.className).slice(0, 36), ...rc(b), ...cs(b, ["fontSize", "fontWeight", "borderRadius", "backgroundColor", "color", "borderTopWidth", "borderTopStyle", "paddingLeft", "paddingTop"]) }));
  out.empties = [...main.querySelectorAll("[class*=empty], [class*=Empty], [class*=honest]")].slice(0, 5).map((b) => ({ text: b.innerText.trim().replace(/\n/g, " | ").slice(0, 80), cls: String(b.className).slice(0, 36), ...rc(b), ...cs(b, ["fontSize", "borderTopStyle", "borderTopWidth", "borderRadius", "paddingTop", "paddingLeft", "backgroundColor", "color"]) }));
  out.links = [...main.querySelectorAll("a")].filter((a) => !a.closest("nav")).slice(0, 5).map((a) => ({ text: a.innerText.slice(0, 30), ...cs(a, [...T, "textUnderlineOffset", "textDecorationColor"]) }));
  out.mainRect = rc(main); out.pageH = document.documentElement.scrollHeight;
  const wrap = h1 && h1.closest("[class*=wrap], [class*=page]"); if (wrap) out.wrap = { cls: String(wrap.className).slice(0, 40), ...rc(wrap), ...cs(wrap, ["paddingTop", "paddingLeft", "maxWidth", "gap"]) };
  return out;
};
for (const h of (process.argv[4] || "#/,#/crm,#/crm/pipeline,#/crm/quotes,#/crm/quotes/quote-s1,#/crm/opportunities/opp-s1,#/contracts,#/contracts/register,#/pos,#/pos/sales,#/pos/till,#/sales/invoices,#/pay-run/commission,#/crm/leads,#/crm/nudges,#/crm/templates").split(",")) {
  await go(page, h, 900); res[h] = await page.evaluate(M);
}
writeFileSync(`../../docs/ux-review/tools/tmp-crm/measure-${W}.json`, JSON.stringify(res, null, 1));
await browser.close(); console.log("done", W);
