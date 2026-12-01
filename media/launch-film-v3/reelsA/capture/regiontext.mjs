// The words inside every screen region the reels show, read from the running product (not from the picture), and a
// search of them for wording the films may not show.   node regiontext.mjs   -> ../screens-text.md
// Regions come from the crop file names (kit/public/reelsA/crops); routes from shots-m.json and shots-m23.json.
// The three sign-off walk states (m-L8-signed, m-L8b-file, m-L10-journal-pr) are re-walked here the same way as walk.mjs.
import { createRequire } from "node:module";
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
const { chromium } = createRequire(import.meta.url)("playwright");
const HERE = path.dirname(fileURLToPath(import.meta.url)), CROPS = path.resolve(HERE, "../../kit/public/reelsA/crops"), BASE = process.env.BASE ?? "http://localhost:4190";
const shots = Object.fromEntries([...JSON.parse(fs.readFileSync(`${HERE}/shots-m.json`)), ...JSON.parse(fs.readFileSync(`${HERE}/shots-m23.json`))].map((s) => [s.name, s]));
const regions = {}; for (const f of fs.readdirSync(CROPS)) { const m = f.match(/^(.*)-(\d+)-(\d+)-(\d+)-(\d+)\.png$/); (regions[m[1]] ??= []).push(m.slice(2).map(Number)); }
const BAD = [/\bpaid\b/i, /\bunpaid\b/i, /pays on/i, /approved/i, /[؀-ۿ]/, /complian/i, /certif/i, /guarantee/i];
const read = (p, r) => p.evaluate(([x, y, w, h]) => { const out = []; const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = tw.nextNode(); n; n = tw.nextNode()) { const t = n.textContent.trim(); if (!t) continue; const rg = document.createRange(); rg.selectNodeContents(n);
    for (const b of rg.getClientRects()) { if (b.width && b.bottom > y && b.top < y + h && b.right > x && b.left < x + w) { const st = getComputedStyle(n.parentElement); if (st.visibility !== "hidden" && st.opacity !== "0") out.push(t); break; } } }
  return out.join(" | "); }, r);
const b = await chromium.launch(); const lines = ["# Words inside every screen region shown in reels 1 to 3", "", "Read from the running product by `reelsA/capture/regiontext.mjs`. Search: paid, unpaid, pays on, approved, Arabic letters, compliance, certification, guarantee.", "", "| Screen | Region | Words | Search |", "|---|---|---|---|"]; let hits = 0;
const add = (name, r, t) => { const bad = BAD.filter((x) => x.test(t)).map(String); hits += bad.length; lines.push(`| ${name} | ${r.join(", ")} | ${t.replace(/\|/g, "·").slice(0, 600)} | ${bad.length ? "**HIT " + bad.join(" ") + "**" : "clean"} |`); };
const mk = async (role) => { const ctx = await b.newContext({ viewport: { width: 430, height: 1500 }, deviceScaleFactor: 1, locale: "en-GB", timezoneId: "Asia/Dubai", reducedMotion: "reduce" }); await ctx.addInitScript((r) => { try { if (!localStorage.getItem("signedIn")) { localStorage.setItem("opening", "seen"); localStorage.setItem("signedIn", r); } } catch {} }, role); return ctx; };
for (const [name, rs] of Object.entries(regions)) { const s = shots[name]; if (!s) continue; const ctx = await mk(s.role ?? "gm"); const p = await ctx.newPage();
  await p.goto(BASE + "/" + (s.route ?? ""), { waitUntil: "networkidle" }); await p.waitForTimeout(700);
  for (const a of s.acts ?? []) { if (a[0] === "click") await p.getByRole(a[1], { name: new RegExp(a[2], "i") }).first().click({ timeout: 4000 }); await p.waitForTimeout(500); }
  for (const r of rs) add(name, r, await read(p, r)); await ctx.close(); }
{ const ctx = await mk("hr"); const p = await ctx.newPage(); const go = async (h) => { await p.goto(BASE + "/" + h, { waitUntil: "networkidle" }); await p.waitForTimeout(600); };
  await go("#/pay-run/fix"); for (let i = 0; i < 2; i++) { await p.getByRole("button", { name: "Enter IBAN" }).first().click(); await p.getByRole("button", { name: "Fill from bank letter" }).click(); await p.getByRole("button", { name: "Save and check" }).click(); await p.waitForTimeout(400); }
  await go("#/pay-run/approve"); await p.getByRole("button", { name: /Demo: switch to Khalid Al Nuaimi/ }).click(); await p.waitForTimeout(500); await p.getByLabel(/I reviewed the changes/).check(); await p.getByRole("button", { name: "Sign off pay run" }).click(); await p.waitForTimeout(500);
  const any = p.getByRole("button", { name: "Sign off anyway" }); if (await any.count()) await any.click(); await p.getByText("Sign-off recorded").waitFor({ timeout: 8000 }); await p.waitForTimeout(700);
  for (const r of regions["m-L8-signed"] ?? []) add("m-L8-signed", r, await read(p, r));
  await go("#/pay-run/pay"); for (const r of regions["m-L8b-file"] ?? []) add("m-L8b-file", r, await read(p, r));
  await go("#/ledger/journals"); await p.getByRole("link", { name: "PR-0001" }).first().click(); await p.getByRole("heading", { level: 1, name: "Journal PR-0001" }).waitFor(); await p.waitForTimeout(600);
  for (const r of regions["m-L10-journal-pr"] ?? []) add("m-L10-journal-pr", r, await read(p, r)); await ctx.close(); }
lines.push("", `Regions: ${lines.length - 6}. Hits: ${hits}.`); fs.writeFileSync(path.resolve(HERE, "../screens-text.md"), lines.join("\n") + "\n"); console.log(lines.slice(-1)[0]); await b.close();
