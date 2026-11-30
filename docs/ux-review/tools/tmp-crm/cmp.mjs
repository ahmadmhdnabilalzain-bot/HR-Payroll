import { open, go } from "./lib.mjs";
const { browser, page } = await open(1440, 900);
const F = () => {
  const g = (el, ks) => { if (!el) return "-"; const s = getComputedStyle(el); return ks.map((k) => s[k]).join(" "); };
  const y = (el) => el ? Math.round(el.getBoundingClientRect().top + scrollY) : "-";
  const hh = (el) => el ? Math.round(el.getBoundingClientRect().height) : "-";
  const main = document.querySelector("main"), h1 = main.querySelector("h1");
  const pills = [...main.querySelectorAll("nav ul a")].filter((a) => getComputedStyle(a).borderTopWidth === "1px");
  const tile = [...main.querySelectorAll("li, article, div")].find((e) => /tile|card|stat/i.test(e.className) && e.getBoundingClientRect().width > 120);
  const th = main.querySelector("th"), td = main.querySelector("tbody td");
  const pb = [...main.querySelectorAll("button, a")].find((b) => /primary/.test(b.className));
  const sb = [...main.querySelectorAll("button, a")].find((b) => /_btn_/.test(b.className) && !/primary/.test(b.className));
  const st = [...main.querySelectorAll("span, em, strong, b")].filter((e) => { const s = getComputedStyle(e); return s.borderTopLeftRadius !== "0px" && e.getBoundingClientRect().height < 34 && e.getBoundingClientRect().height > 12 && e.innerText.trim().length > 1 && e.innerText.length < 24; });
  const em = [...main.querySelectorAll("p, div")].filter((e) => getComputedStyle(e).borderTopStyle === "dashed" || /empty/i.test(e.className));
  return {
    h1: h1 && `${h1.innerText} | ${g(h1, ["fontSize", "fontWeight", "lineHeight"])} y=${y(h1)} stateWord=${!!(h1.parentElement.querySelector("[data-d=state]") || /\n/.test(h1.parentElement.innerText))} crumbs=${!!main.querySelector("nav ol")}`,
    lede: (() => { const p = main.querySelector("p"); return p && `${g(p, ["fontSize", "color"])} y=${y(p)} "${p.innerText.slice(0, 50)}"`; })(),
    pills: pills.length ? `${pills.length} pills h=${hh(pills[0])} ${g(pills[0], ["fontSize", "fontWeight", "borderRadius", "borderTopColor", "paddingLeft"])} y=${y(pills[0])} cur=${g(pills.find((p) => p.getAttribute("aria-current")), ["backgroundColor", "color"])}` : "-",
    tile: tile && `${tile.tagName}.${String(tile.className).slice(0, 22)} ${Math.round(tile.getBoundingClientRect().width)}x${hh(tile)} pad=${g(tile, ["paddingTop", "paddingLeft"])} r=${g(tile, ["borderRadius"])} border=${g(tile, ["borderTopWidth", "borderTopColor"])} bg=${g(tile, ["backgroundColor"])} gap=${g(tile, ["gap"])} kids=[${[...tile.children].map((k) => k.tagName + ":" + g(k, ["fontSize", "fontWeight", "textDecorationLine"]) + ":h" + hh(k) + ":" + k.innerText.slice(0, 16).replace(/\n/g, " ")).join(" | ")}]`,
    tiles: [...main.querySelectorAll("[class*=tile]")].filter((e) => e.tagName !== "UL").map((e) => Math.round(e.getBoundingClientRect().width) + "x" + hh(e)).join(","),
    h2: (() => { const h = main.querySelector("h2"); return h && g(h, ["fontSize", "fontWeight", "marginTop"]); })(),
    th: th && `${g(th, ["fontSize", "fontWeight", "color", "textTransform", "paddingTop", "paddingLeft", "backgroundColor", "borderBottomWidth", "borderBottomColor"])} h=${hh(th)}`,
    td: td && `${g(td, ["fontSize", "paddingTop", "paddingLeft", "verticalAlign"])} h=${hh(td)} wrap=${String(td.closest("table").className).slice(0, 20)}/${String(td.closest("table").parentElement.className).slice(0, 20)}`,
    primary: pb && `"${pb.innerText.trim()}" ${Math.round(pb.getBoundingClientRect().width)}x${hh(pb)} ${g(pb, ["fontSize", "fontWeight", "borderRadius", "backgroundColor"])}`,
    secondary: sb && `"${sb.innerText.trim()}" ${Math.round(sb.getBoundingClientRect().width)}x${hh(sb)} ${g(sb, ["fontSize", "fontWeight", "borderRadius", "backgroundColor", "borderTopColor"])}`,
    status: st.slice(0, 4).map((e) => `"${e.innerText.trim()}" .${String(e.className).slice(0, 18)} h=${hh(e)} ${g(e, ["fontSize", "fontWeight", "borderRadius", "borderTopWidth", "borderTopStyle", "backgroundColor", "color", "paddingLeft"])}`),
    empty: em.slice(0, 3).map((e) => `.${String(e.className).slice(0, 22)} "${e.innerText.slice(0, 50).replace(/\n/g, " | ")}" ${g(e, ["fontSize", "borderTopStyle", "borderRadius", "paddingTop", "paddingLeft", "backgroundColor"])} h=${hh(e)}`),
    links: (() => { const a = [...main.querySelectorAll("a")].find((x) => !x.closest("nav") && getComputedStyle(x).textDecorationLine === "underline"); return a && `"${a.innerText.slice(0, 20)}" ${g(a, ["fontSize", "fontWeight", "textDecorationLine", "textUnderlineOffset"])}`; })(),
  };
};
for (const h of process.argv[2].split(",")) { await go(page, h, 900); console.log("=====", h); const r = await page.evaluate(F);
  for (const [k, v] of Object.entries(r)) if (v && v.length !== 0) console.log("  " + k + ":", Array.isArray(v) ? "\n     " + v.join("\n     ") : v); }
await browser.close();
