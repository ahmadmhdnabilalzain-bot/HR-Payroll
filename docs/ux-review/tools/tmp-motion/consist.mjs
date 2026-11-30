import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
const ls = (d) => { const o = []; (function w(x) { for (const f of readdirSync(x)) { const p = join(x, f); statSync(p).isDirectory() ? w(p) : p.endsWith(".css") && o.push(p); } })(d); return o; };
const pick = { home: "src/home", crm: "src/crm", ledger: "src/ledger", purchase: "src/purchase", stock: "src/stock", recruiting: "src/recruiting", reports: "src/reports", insights: "src/insights", desk: "src/desk", payables: "src/payables", people: "src/people", setup: "src/setup", "ui/templates": "src/ui/templates", "ui/button": "src/ui" , shell: "src/shell" };
for (const [k, d] of Object.entries(pick)) {
  const files = k === "ui/button" ? ["src/ui/button.module.css", "src/ui/Row.module.css", "src/ui/RowLink.module.css", "src/ui/TabsBar.module.css"] : ls(d);
  let rules = 0, hover = 0, hoverGuard = 0, active = 0, focus = 0, trans = 0, anim = 0, kf = 0; const tv = {}; let lines = 0, pressScale = {};
  for (const f of files) { const s = readFileSync(f, "utf8").replace(/\/\*[\s\S]*?\*\//g, ""); lines += s.split("\n").length;
    hover += (s.match(/:hover/g) || []).length; active += (s.match(/:active/g) || []).length; focus += (s.match(/:focus-visible/g) || []).length;
    hoverGuard += (s.match(/@media\s*\(hover:\s*hover\)/g) || []).length; kf += (s.match(/@keyframes/g) || []).length; anim += (s.match(/[^-]animation(-name)?:/g) || []).length;
    for (const m of s.matchAll(/transition:\s*([^;]+);/g)) { trans++; const v = m[1].replace(/\s+/g, " "); for (const t of v.matchAll(/var\((--[\w-]+)|(\d+ms)|cubic-bezier\([^)]*\)|\b(ease(-in|-out|-in-out)?|linear)\b/g)) { const key = t[1] || t[0]; tv[key] = (tv[key] || 0) + 1; } }
    for (const m of s.matchAll(/:active[^{]*\{([^}]*)\}/g)) { const sc = m[1].match(/scale\(([\d.]+)\)|translateY\(([\d.]+px)\)|opacity:\s*([\d.]+)/); const key = sc ? sc[0] : (m[1].match(/background[^;]*/) ? "bg-only" : "other"); pressScale[key] = (pressScale[key] || 0) + 1; } }
  console.log(`${k.padEnd(13)} files ${String(files.length).padStart(3)} lines ${String(lines).padStart(5)} | :hover ${hover} (guarded blocks ${hoverGuard}) :active ${active} :focus-visible ${focus} | transition decls ${trans} animation decls ${anim} keyframes ${kf}\n     tokens: ${Object.entries(tv).sort((a, b) => b[1] - a[1]).map(([a, b]) => a + "×" + b).join(" ")}\n     press: ${JSON.stringify(pressScale)}`);
}
