import { open } from "./lib.mjs";
import { writeFileSync } from "node:fs";
const mode = process.argv[2];
const OUT = "../../docs/ux-review/shots/motion";
const inits = {
  noanimate: () => { try { delete Element.prototype.animate; delete Element.prototype.getAnimations; } catch {} },
  paused: () => { const add = () => { const s = document.createElement("style"); s.textContent = "*,*::before,*::after{animation-play-state:paused!important}"; (document.head || document.documentElement).appendChild(s); };
    if (document.documentElement) add(); else document.addEventListener("readystatechange", add, { once: true }); },
  dropped: () => { const add = () => { const s = document.createElement("style"); s.textContent = "*,*::before,*::after{animation:none!important;transition:none!important}"; (document.head || document.documentElement).appendChild(s); }; if (document.documentElement) add(); else document.addEventListener("readystatechange", add, { once: true }); },
  nowebgl: () => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { if (/webgl/i.test(String(t))) return null; return g.call(this, t, ...a); };
    if (window.OffscreenCanvas) { const og = OffscreenCanvas.prototype.getContext; OffscreenCanvas.prototype.getContext = function (t, ...a) { if (/webgl/i.test(String(t))) return null; return og.call(this, t, ...a); }; } },
};
const first = process.argv.includes("--first");
const { browser, page, errors } = await open({ init: inits[mode], args: mode === "nowebgl" ? ["--disable-gpu"] : [], seen: !first, nogoto: true });
page.on("console", (m) => { if (m.type() === "error") errors.push("console: " + m.text().slice(0, 160)); });
await page.goto("http://localhost:4317/");
if (first) { for (const t of [200, 600, 1500, 3000]) { await page.waitForTimeout(t === 200 ? 200 : t - (t === 600 ? 200 : t === 1500 ? 600 : 1500));
    console.log(`first-load ${mode} @${t}ms`, JSON.stringify(await page.evaluate(() => ({ mode: document.querySelector("[data-mode]")?.dataset.mode ?? null, canvas: !!document.querySelector("canvas"), h1: document.querySelector("main h1")?.innerText ?? null, inert: !!document.querySelector("[inert]"), skip: [...document.querySelectorAll("button")].filter((b) => /skip/i.test(b.innerText)).map((b) => b.innerText), opening: localStorage.getItem("opening") }))));
    if (t === 600 || t === 3000) await page.screenshot({ path: `${OUT}/failopen-${mode}-first-${t}.jpg`, type: "jpeg", quality: 55 }); } }
await page.waitForSelector("main h1", { timeout: 20000 }).catch(() => console.log("NO h1"));
await page.waitForTimeout(1500);
const scan = () => {
  const out = []; const seenKey = new Set();
  const nm = (el) => el.tagName.toLowerCase() + "." + String(el.className?.baseVal ?? el.className).split(" ").slice(0, 2).join(".").slice(0, 50);
  const els = [...document.querySelectorAll("main *, dialog[open] *, [role=dialog] *, header *, nav *, [role=status] *")];
  let hidden = 0, dead = 0, total = 0;
  for (const el of els) {
    const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.nodeValue.trim().length > 1);
    const act = el.matches("button, a[href], input, select, textarea, [role=tab]");
    if (!own && !act) continue;
    const r = el.getBoundingClientRect(); if (r.width < 2 || r.height < 2) continue;
    if (el.closest("[aria-hidden='true'], .visually-hidden, [hidden], [inert]")) continue;
    const cs = getComputedStyle(el); if (cs.display === "none" || cs.visibility === "hidden") continue;
    if (cs.clipPath && cs.clipPath !== "none" && r.width <= 2) continue;
    total++;
    let o = 1, culprit = null, tf = null;
    for (let e = el; e && e !== document.documentElement; e = e.parentElement) { const s = getComputedStyle(e); const eo = Number(s.opacity); if (eo < 0.99 && !culprit) culprit = e; o *= eo;
      if (s.animationName !== "none" && s.transform !== "none" && !tf) tf = nm(e) + " " + s.animationName + " " + s.transform; }
    if (o < 0.45) { hidden++; const cs2 = getComputedStyle(culprit); const k = nm(culprit) + "|" + cs2.animationName;
      if (!seenKey.has(k)) { seenKey.add(k); out.push({ kind: "INVISIBLE", op: +o.toFixed(2), culprit: nm(culprit), anim: cs2.animationName, playState: cs2.animationPlayState, trans: cs2.transitionProperty.slice(0, 40), sample: (el.innerText || el.getAttribute("aria-label") || "").trim().slice(0, 40), n: 1 }); } else out.find((x) => x.culprit === nm(culprit)).n++; }
    else if (tf && !seenKey.has("T" + tf)) { seenKey.add("T" + tf); out.push({ kind: "OFFSET", detail: tf.slice(0, 120), sample: (el.innerText || "").trim().slice(0, 30) }); }
    if (act && r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth && !el.disabled) { const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      if (hit && !(el.contains(hit) || hit.contains(el) || hit.closest("label")?.contains(el)) && !el.closest("dialog") === !hit.closest("dialog")) { dead++; if (out.filter((x) => x.kind === "COVERED").length < 4) out.push({ kind: "COVERED", el: nm(el), by: nm(hit), sample: (el.innerText || "").trim().slice(0, 30) }); } }
  }
  const main = document.querySelector("main");
  return { h1: document.querySelector("main h1")?.innerText ?? null, mainChars: main ? main.innerText.trim().length : 0, total, hidden, dead, out,
    pausedAnims: [...new Set([...document.querySelectorAll("*")].flatMap((e) => [null, "::before", "::after"].map((p) => { const s = getComputedStyle(e, p); return s.animationName !== "none" && s.animationName !== "boot-reveal" ? s.animationName + (p || "") + " op=" + s.opacity + " tf=" + (s.transform === "none" ? "-" : s.transform.slice(0, 34)) + " clip=" + (s.clipPath === "none" ? "-" : "y") : null; })).filter(Boolean))].slice(0, 40) };
};
const report = {};
async function stop(label, act, shot) { if (act) await act(); await page.waitForTimeout(1300); const r = await page.evaluate(scan); report[label] = r;
  console.log(`## ${mode} ${label}: h1=${r.h1} chars=${r.mainChars} checked=${r.total} invisible=${r.hidden} covered=${r.dead}`); for (const o of r.out) console.log("   ", JSON.stringify(o)); if (mode === "paused") console.log("    anims:", r.pausedAnims.join(" ; "));
  if (shot || r.hidden > 0) await page.screenshot({ path: `${OUT}/failopen-${mode}-${label.replace(/[^a-z0-9]+/gi, "-")}.jpg`, type: "jpeg", quality: 55 }); }
const hash = (h) => () => page.evaluate((x) => { location.hash = x; }, h);
await stop("home", null, true);
await stop("people", () => page.locator("nav a[href='#/people']").first().click());
await stop("payrun", hash("#/pay-run/review"));
await stop("reports-summary", hash("#/reports/summary"));
await stop("reports-trend", hash("#/reports/trend"));
await stop("crm", hash("#/crm"));
await stop("journals", hash("#/ledger/journals"));
await stop("insights", hash("#/insights"));
await stop("timeoff", hash("#/time-off"));
await stop("org", hash("#/people/team/org"));
await stop("home2", hash("#/home"));
await stop("drawer", () => page.getByRole("button", { name: /^Why this number/ }).first().click(), true);
await page.keyboard.press("Escape"); await page.waitForTimeout(600);
console.log("drawer closed:", await page.evaluate(() => document.querySelectorAll("dialog[open]").length === 0));
await stop("palette", () => page.keyboard.press("Control+k"), true);
await page.keyboard.type("payslip"); await page.waitForTimeout(500); await page.keyboard.press("Enter"); await page.waitForTimeout(900);
console.log("palette Enter went to:", await page.evaluate(() => location.hash + " | " + document.querySelector("main h1")?.innerText));
await stop("after-palette", null);
await stop("role-menu", async () => { await page.evaluate(() => { location.hash = "#/home"; }); await page.waitForTimeout(800); await page.getByRole("button", { name: /^Signed in as/ }).click(); });
await stop("role-gm", () => page.getByRole("menuitemradio", { name: /General manager/ }).first().click(), mode === "paused");
writeFileSync(new URL(`./failopen-${mode}.json`, import.meta.url), JSON.stringify(report, null, 1));
console.log("errors", errors.slice(0, 6)); await browser.close();
