#!/usr/bin/env node
// UX review harness (review only; not product code).
// node shoot.mjs --role hr --vp desktop --out ../shots/x --routes '#/a,#/b'
//   [--state file.json] [--theme dark] [--reduced] [--full] [--metrics f]
//   [--save-state file.json] [--noshot]
// Routes may be "name=#/hash". Run from apps/web so playwright resolves.
import { createRequire } from "node:module";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
const require = createRequire(process.cwd() + "/");
const { chromium } = require("@playwright/test");
const arg = (k, d = null) => {
  const i = process.argv.indexOf("--" + k);
  if (i < 0) return d;
  const v = process.argv[i + 1];
  return v === undefined || v.startsWith("--") ? true : v;
};
const VP = { desktop: [1440, 900], laptop: [1280, 720],
  phone: [390, 844] };
const role = arg("role", "hr"), vp = arg("vp", "desktop");
const out = arg("out", "../shots/misc"), base = arg("base",
  "http://localhost:4317");
const routes = String(arg("routes", "#/")).split(",").map((r) => {
  const i = r.indexOf("=#");
  return i > 0 ? { name: r.slice(0, i), hash: r.slice(i + 1) }
    : { name: r.replace(/^#\/?/, "").replace(/[^a-z0-9]+/gi, "-")
      .replace(/^-|-$/g, "") || "home", hash: r };
});
const TOKENS = [12, 13, 15, 17, 22, 28, 56];
function measure(tokens) {
  const vis = (el) => {
    const r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) return false;
    const s = getComputedStyle(el);
    return s.visibility !== "hidden" && s.display !== "none" &&
      Number(s.opacity) > 0.05;
  };
  const sel = (el) => {
    const c = typeof el.className === "string" ? el.className
      .split(/\s+/).filter(Boolean).slice(0, 2).join(".") : "";
    return el.tagName.toLowerCase() + (c ? "." + c : "");
  };
  const fonts = {}, bad = [];
  const walker = document.createTreeWalker(document.body,
    NodeFilter.SHOW_TEXT);
  let n;
  while ((n = walker.nextNode())) {
    if (!n.nodeValue.trim()) continue;
    const el = n.parentElement;
    if (!el || !vis(el) || el.closest("svg")) continue;
    const px = Math.round(parseFloat(getComputedStyle(el).fontSize) * 10)
      / 10;
    fonts[px] = (fonts[px] || 0) + 1;
    if (!tokens.includes(px) && bad.length < 8) {
      bad.push({ px, el: sel(el), text: n.nodeValue.trim().slice(0, 40) });
    }
  }
  const w = innerWidth;
  const wide = [];
  for (const el of document.querySelectorAll("main *, header *")) {
    const r = el.getBoundingClientRect();
    if (r.width > 0 && (r.right > w + 2 || r.left < -2) && vis(el)) {
      let p = el.parentElement, scroller = false;
      while (p && p !== document.body) {
        const o = getComputedStyle(p).overflowX;
        if (o === "auto" || o === "scroll" || o === "hidden") {
          scroller = true; break;
        }
        p = p.parentElement;
      }
      if (!scroller && wide.length < 6) {
        wide.push({ el: sel(el), right: Math.round(r.right) });
      }
    }
  }
  const scrollers = [];
  for (const el of document.querySelectorAll("main *, nav *, header *")) {
    const o = getComputedStyle(el).overflowX;
    if ((o === "auto" || o === "scroll") &&
      el.scrollWidth > el.clientWidth + 8 && vis(el)) {
      scrollers.push({ el: sel(el), scroll: el.scrollWidth,
        client: el.clientWidth });
    }
  }
  const small = [];
  let taps = 0;
  for (const el of document.querySelectorAll("a[href], button, " +
    "input:not([type=hidden]), select, textarea, [role=button], " +
    "[role=tab], [role=menuitem], [role=switch], summary")) {
    if (!vis(el)) continue;
    const r = el.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight * 3) continue;
    taps++;
    if (r.height < 43.5 || r.width < 43.5) {
      // inline text links inside paragraphs are exempt by WCAG 2.5.8
      const inline = el.tagName === "A" &&
        getComputedStyle(el).display.startsWith("inline") &&
        el.parentElement && el.parentElement.innerText.length >
        el.innerText.length + 20;
      if (!inline && small.length < 400) {
        small.push({ el: sel(el), w: Math.round(r.width),
          h: Math.round(r.height),
          text: (el.innerText || el.getAttribute("aria-label") || "")
            .trim().slice(0, 30) });
      }
    }
  }
  const h1 = [...document.querySelectorAll("main h1, h1")].filter(vis);
  const st = (el, keys) => {
    if (!el) return null;
    const s = getComputedStyle(el), o = {};
    for (const k of keys) o[k] = s[k];
    return o;
  };
  const main = document.querySelector("main");
  const th = main && main.querySelector("th");
  const td = main && main.querySelector("tbody td");
  const btn = main && [...main.querySelectorAll("button")].find(vis);
  const radii = {}, pads = {};
  if (main) {
    for (const el of main.querySelectorAll("section, article, li, div")) {
      const s = getComputedStyle(el);
      if (s.borderTopWidth === "0px" && s.boxShadow === "none" &&
        (s.backgroundColor === "rgba(0, 0, 0, 0)")) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 160 || r.height < 60 || !vis(el)) continue;
      if (s.borderTopLeftRadius === "0px") continue;
      radii[s.borderTopLeftRadius] = (radii[s.borderTopLeftRadius] || 0) + 1;
      const p = s.paddingTop + " " + s.paddingLeft;
      pads[p] = (pads[p] || 0) + 1;
    }
  }
  const text = main ? main.innerText : document.body.innerText;
  return {
    title: h1[0] ? h1[0].innerText.trim().slice(0, 80) : null,
    h1count: h1.length,
    h1: st(h1[0], ["fontSize", "fontWeight", "lineHeight", "marginTop",
      "marginBottom", "letterSpacing"]),
    h1top: h1[0] ? Math.round(h1[0].getBoundingClientRect().top) : null,
    h1left: h1[0] ? Math.round(h1[0].getBoundingClientRect().left) : null,
    mainPad: st(main, ["paddingTop", "paddingLeft", "paddingRight",
      "maxWidth"]),
    mainW: main ? Math.round(main.getBoundingClientRect().width) : null,
    th: st(th, ["fontSize", "fontWeight", "textTransform", "color",
      "paddingTop", "paddingLeft", "letterSpacing", "backgroundColor"]),
    td: st(td, ["fontSize", "paddingTop", "paddingLeft", "height"]),
    btn: btn ? { ...st(btn, ["fontSize", "fontWeight", "borderRadius",
      "height", "paddingLeft", "backgroundColor"]),
      text: btn.innerText.trim().slice(0, 24) } : null,
    tables: main ? main.querySelectorAll("table").length : 0,
    fonts, badFonts: bad,
    docOverflow: document.documentElement.scrollWidth - w,
    wide, scrollers, taps, smallTaps: small.length,
    smallSample: small.slice(0, 10),
    radii, pads,
    chars: text.trim().length,
    pageH: document.documentElement.scrollHeight,
    anims: document.getAnimations().length,
    empty: /nothing (here|is|has|to)|no .{3,30} yet|not .{0,20}yet/i
      .test(text) ? (text.match(new RegExp(
        "[^.\\n]*(nothing (here|is|has|to)|no .{3,30} yet)[^.\\n]*", "i"))
        || [""])[0].trim().slice(0, 90) : null,
  };
}
const [w, h] = VP[vp] ?? vp.split("x").map(Number);
const browser = await chromium.launch({
  args: ["--disable-dev-shm-usage"] });
const ctx = await browser.newContext({
  viewport: { width: w, height: h }, deviceScaleFactor: 1,
  isMobile: vp === "phone", hasTouch: vp === "phone",
  reducedMotion: arg("reduced") ? "reduce" : "no-preference",
  colorScheme: arg("theme") === "dark" ? "dark" : "light",
});
const state = arg("state") ? JSON.parse(readFileSync(arg("state"),
  "utf8")) : null;
await ctx.addInitScript(([r, st, theme]) => {
  try {
    localStorage.setItem("opening", "seen");
    if (!sessionStorage.getItem("__ux_seeded")) {
      localStorage.setItem("signedIn", r);
      // The app keeps the theme in `prefs` JSON (lib/prefs.ts).
      if (theme) localStorage.setItem("prefs",
        JSON.stringify({ lang: "en", theme }));
      if (st) for (const [k, v] of Object.entries(st)) {
        sessionStorage.setItem(k, v);
      }
      sessionStorage.setItem("__ux_seeded", "1");
    }
  } catch { /* storage blocked */ }
}, [role, state, arg("theme") === true ? null : arg("theme")]);
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(String(e).slice(0, 200)));
mkdirSync(out, { recursive: true });
await page.goto(base + "/");
await page.waitForSelector("main, h1", { timeout: 15000 }).catch(() => {});
const results = [];
for (const r of routes) {
  await page.evaluate((hsh) => { location.hash = hsh; }, r.hash);
  await page.waitForTimeout(Number(arg("wait", 700)));
  await page.evaluate(() => document.fonts && document.fonts.ready);
  let m = null;
  try { m = await page.evaluate(measure, TOKENS); } catch (e) {
    m = { error: String(e).slice(0, 120) };
  }
  const file = `${out}/${r.name}--${role}-${vp}` +
    (arg("theme") && arg("theme") !== true ? `-${arg("theme")}` : "") +
    ".jpg";
  if (!arg("noshot")) {
    await page.screenshot({ path: file, type: "jpeg",
      quality: Number(arg("q", 58)), fullPage: !!arg("full") });
  }
  results.push({ route: r.hash, role, vp, shot: arg("noshot") ? null
    : file, ...m });
  const flag = [m.docOverflow > 2 ? `OVERFLOW+${m.docOverflow}` : "",
    m.badFonts?.length ? `font:${m.badFonts.map((b) => b.px).join("/")}`
      : "", m.smallTaps ? `tap<44:${m.smallTaps}` : "",
    m.h1count !== 1 ? `h1x${m.h1count}` : ""].filter(Boolean).join(" ");
  console.log(`${r.hash} | ${m.title} | ${flag}`);
}
if (arg("save-state")) {
  const s = await page.evaluate(() => Object.fromEntries(
    Object.entries(sessionStorage).filter(([k]) => k !== "__ux_seeded")));
  writeFileSync(arg("save-state"), JSON.stringify(s));
}
if (arg("metrics")) writeFileSync(arg("metrics"),
  JSON.stringify(results, null, 1));
if (errors.length) console.log("PAGE ERRORS:", errors.slice(0, 5));
await browser.close();
