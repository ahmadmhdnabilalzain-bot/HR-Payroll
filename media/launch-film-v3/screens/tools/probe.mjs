// Dump a pruned DOM skeleton (tag, class, text, key computed styles) of a real app route, for building faithful video-only screens.
import { createRequire } from "node:module";
import path from "node:path"; import { fileURLToPath } from "node:url";
const HERE = path.dirname(fileURLToPath(import.meta.url));
const req = createRequire(path.resolve(HERE, "../../../../apps/web/package.json"));
const { chromium } = req("@playwright/test");
const [route = "", role = "hr", sel = "body", depth = "7"] = process.argv.slice(2);
const b = await chromium.launch({ executablePath: "/usr/bin/google-chrome" });
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, locale: "en-GB", timezoneId: "Asia/Dubai", reducedMotion: "reduce" });
await ctx.addInitScript((r) => { localStorage.setItem("opening", "seen"); localStorage.setItem("signedIn", r); }, role);
const p = await ctx.newPage();
await p.goto("http://localhost:4190/" + route, { waitUntil: "networkidle" }); await p.waitForTimeout(1200);
const out = await p.evaluate(({ sel, depth }) => {
  const K = ["display","position","width","height","padding","margin","gap","font-size","font-weight","line-height","letter-spacing","color","background-color","border","border-bottom","border-radius","box-shadow","flex-direction","align-items","justify-content","grid-template-columns","text-decoration-line","font-feature-settings","text-transform"];
  const skip = new Set(["none","normal","auto","0px","rgba(0, 0, 0, 0)","static","row","start"]);
  const walk = (el, d, ind) => {
    const cs = getComputedStyle(el); const r = el.getBoundingClientRect();
    if (cs.display === "none") return ""; if (r.width === 0 && cs.display !== "contents") return "";
    const st = K.map(k => [k, cs.getPropertyValue(k)]).filter(([k, v]) => v && !skip.has(v) && !(k==="border"&&v.startsWith("0px")) && !(k==="border-bottom"&&v.startsWith("0px"))).map(([k,v]) => k+":"+v).join("; ");
    const own = [...el.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent.trim()).join(" ").slice(0, 60);
    let s = `${ind}<${el.tagName.toLowerCase()}${el.getAttribute("role")?" role="+el.getAttribute("role"):""}> [${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}] "${own}" {${st}}\n`;
    if (el.tagName === "svg") return s + ind + "  " + el.outerHTML.slice(0, 600) + "\n";
    if (d > 0) for (const c of el.children) s += walk(c, d - 1, ind + "  ");
    return s;
  };
  const root = document.querySelector(sel); return root ? walk(root, +depth, "") : "no match";
}, { sel, depth });
console.log(out); await b.close();
