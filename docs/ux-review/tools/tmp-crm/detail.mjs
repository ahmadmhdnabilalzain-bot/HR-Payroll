import { open, go, shot } from "./lib.mjs";
let { browser, page } = await open(1440, 900);
const J = (o) => console.log(JSON.stringify(o));
await go(page, "#/crm");
J(await page.evaluate(() => [...document.querySelectorAll("main ul[class*=tiles] > li")].map((li) => {
  const t = li.getBoundingClientRect(); const a = li.querySelector("a"); const rng = document.createRange(); rng.selectNodeContents(a); const ar = rng.getBoundingClientRect();
  const num = li.querySelector("[class*=tileNum]"); const leafs = [...num.querySelectorAll("*")].filter((x) => x.children.length === 0 && x.getBoundingClientRect().width > 0 && getComputedStyle(x).clip === "auto");
  const big = leafs.length ? leafs.map((x) => x.innerText + ":" + getComputedStyle(x).fontSize + "/" + getComputedStyle(x).fontWeight).join(",") : num.innerText + ":" + getComputedStyle(num).fontSize;
  const r2 = document.createRange(); r2.selectNodeContents(num); const nr = r2.getBoundingClientRect();
  return { title: a.innerText, titleTextTop: Math.round(ar.top - t.top), titleLines: Math.round(ar.height / 22.5), linkBoxH: Math.round(a.getBoundingClientRect().height), figTop: Math.round(nr.top - t.top), figH: Math.round(nr.height), fig: big, h: Math.round(t.height) }; })));
J(await page.evaluate(() => { const m = document.querySelector("main [class*=money]"); return [...m.querySelectorAll("*")].map((x) => x.className.toString().slice(0, 20) + ":" + x.innerText.slice(0, 12) + ":" + getComputedStyle(x).fontSize + ":" + getComputedStyle(x).position); }));
await go(page, "#/crm/pipeline");
J(await page.evaluate(() => { const b = document.querySelector("[class*=board]"); const s = getComputedStyle(b);
  return { draggable: document.querySelectorAll("[draggable=true]").length, cursor: getComputedStyle(b.querySelector("article")).cursor, tabindex: b.getAttribute("tabindex"), role: b.getAttribute("role"), scrollbarWidth: s.scrollbarWidth, snap: s.scrollSnapType, mask: s.maskImage, pb: s.paddingBottom, boardH: b.clientHeight, cols: [...b.children].map((c) => c.querySelector("h2").innerText + ":" + c.querySelectorAll("article").length + ":h" + Math.round(c.getBoundingClientRect().height)), visibleCols: [...b.children].filter((c) => c.getBoundingClientRect().right <= innerWidth - 44).length,
    colHead: [...b.children[0].querySelector("[class*=colHead]").children].map((k) => k.tagName + ":" + k.innerText.slice(0, 22).replace(/\n/g, " ") + ":" + getComputedStyle(k).fontSize + ":" + getComputedStyle(k).color),
    totals: (() => { const t = document.querySelector("main [class*=total], main dl"); return t && t.className + ":" + t.innerText.replace(/\n/g, " ").slice(0, 80) + ":" + getComputedStyle(t).fontSize; })() }; }));
// scroll board to the right and shoot
await page.evaluate(() => { document.querySelector("[class*=board]").scrollLeft = 9999; }); await page.waitForTimeout(300);
await shot(page, "crm-pipeline-scrolled-right--hr-desktop");
await go(page, "#/crm/quotes/quote-s1");
J(await page.evaluate(() => { const main = document.querySelector("main"); const rc = (e) => { if (!e) return null; const r = e.getBoundingClientRect(); return [Math.round(r.x), Math.round(r.y + scrollY), Math.round(r.width), Math.round(r.height)]; };
  const tbl = main.querySelector("table"); const tot = [...main.querySelectorAll("dl, div, table")].find((e) => /^Subtotal/.test(e.innerText.trim()) && e.innerText.length < 200);
  const all = [...main.querySelectorAll("section, div, article")];
  const meta = [...main.querySelectorAll("dl, div")].find((e) => /^Company/.test(e.innerText.trim()) && getComputedStyle(e).display === "grid");
  return { table: rc(tbl), lastCol: rc(tbl.querySelector("tr td:last-child")), totals: rc(tot), totCls: tot && tot.className, totFont: tot && getComputedStyle(tot).fontSize, totalRow: (() => { const t = [...tot.children].pop(); return t.innerText.replace(/\n/g, " ") + ":" + getComputedStyle(t).fontSize + "/" + getComputedStyle(t).fontWeight + ":" + [...t.querySelectorAll("*")].filter((x) => !x.children.length).map((x) => getComputedStyle(x).fontSize + "/" + getComputedStyle(x).fontWeight).join(","); })(),
    meta: meta && { r: rc(meta), cols: getComputedStyle(meta).gridTemplateColumns, kids: [...meta.children].map((k) => k.innerText.replace(/\n/g, "=").slice(0, 60)) },
    h2s: [...main.querySelectorAll("h2, h3")].map((h) => h.tagName + ":" + h.innerText + "@" + Math.round(h.getBoundingClientRect().top + scrollY) + ":" + getComputedStyle(h).fontSize),
    pdf: (() => { const b = [...main.querySelectorAll("button, a")].find((x) => /PDF/.test(x.innerText)); return b && { r: rc(b), tag: b.tagName, cls: b.className }; })(),
    stamp: !!main.querySelector("[data-stamp], [class*=stamp], [class*=SignStamp]"), paper: !!main.querySelector("[class*=paper]"), pageH: document.documentElement.scrollHeight }; }));
await page.screenshot({ path: "../../docs/ux-review/shots/crm/crm-quotes-quote-s1-full--hr-desktop.jpg", type: "jpeg", quality: 50, fullPage: true });
await go(page, "#/contracts");
J(await page.evaluate(() => { const b = [...document.querySelectorAll("main button")].find((x) => /Rules used/.test(x.innerText)); const r = b.getBoundingClientRect(); const rg = document.createRange(); rg.selectNodeContents(b); const t = rg.getBoundingClientRect(); const s = getComputedStyle(b);
  return { btn: [Math.round(r.width), Math.round(r.height)], textTopInBtn: Math.round(t.top - r.top), textH: Math.round(t.height), cls: b.className, display: s.display, alignItems: s.alignItems, pad: s.padding, radius: s.borderRadius, parent: b.parentElement.className, parentH: Math.round(b.parentElement.getBoundingClientRect().height) }; }));
await browser.close();
({ browser, page } = await open(390, 844, "hr", true));
for (const [h, n] of [["#/crm/pipeline", "crm-pipeline--hr-phone"], ["#/crm/templates", "crm-templates--hr-phone"], ["#/crm", "crm-top--hr-phone"], ["#/pos/till", "pos-till--hr-phone"]]) { await go(page, h, 900); await shot(page, n); }
await go(page, "#/crm/pipeline");
J(await page.evaluate(() => ({ firstCardY: Math.round(document.querySelector("main article").getBoundingClientRect().top), tabsH: Math.round(document.querySelector("main nav").getBoundingClientRect().height), pageH: document.documentElement.scrollHeight, fixedBars: [...document.querySelectorAll("body *")].filter((e) => getComputedStyle(e).position === "fixed" && e.getBoundingClientRect().height > 30 && e.getBoundingClientRect().width > 300).map((e) => e.className.toString().slice(0, 30) + ":" + Math.round(e.getBoundingClientRect().top) + "+" + Math.round(e.getBoundingClientRect().height) + ":" + e.innerText.slice(0, 20).replace(/\n/g, " ")) })));
await browser.close();
