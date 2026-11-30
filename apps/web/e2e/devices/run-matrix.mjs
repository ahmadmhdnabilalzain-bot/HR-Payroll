/**
 * Walks the phone matrix against a running copy of the built app and
 * returns one record per device, orientation, language, seat and route.
 * One browser at a time (one config, then it is closed); every config
 * is written to <out>/partial/<config>.json as soon as it is done, so
 * a long run resumes (`resume: true`) where it stopped.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync }
  from "node:fs";
import { join } from "node:path";
import { chromium, webkit } from "@playwright/test";
import { LIMITS, ROUTES, deviceOptions } from "./matrix.mjs";
import { probe } from "./probe.mjs";

const ENGINES = { chromium, webkit };
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9+]+/g, "-")
  .replace(/^-|-$/g, "");

/** The folder name of a config's screenshots. */
export const configName = (device, orientation, lang) =>
  `${slug(device.name)}-${orientation}${lang === "ar" ? "-ar" : ""}`;

/** Waits until the page stops changing height (entrance motion done). */
const settle = (page) => page.evaluate(() => new Promise((done) => {
  let last = -1;
  let same = 0;
  const t0 = performance.now();
  const tick = () => {
    const h = document.documentElement.scrollHeight;
    same = h === last ? same + 1 : 0;
    last = h;
    if (same >= 12 || performance.now() - t0 > 2500) done(undefined);
    else requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}));

const shell = (l) => readFileSync(new URL(
  `../../src/i18n/${l}/shell.ts`, import.meta.url), "utf8");
const word = (src, k) => new RegExp(`\\b${k}:\\s*"([^"]*)"`).exec(src)?.[1];

/** The headings of the shell's "not for you" and "no such page" pages. */
export const OUTSIDE = ["en", "ar"].flatMap((l) => {
  const src = shell(l);
  return ["outsideTitle", "missingTitle"].map((k) => word(src, k))
    .concat((word(src, "outsideFor") ?? "").split("{who}")[0].trim())
    .filter((w) => w !== undefined && w !== "");
});

/** Why a route was not measured, or null when the page is the route. */
export function notMeasured(want, st) {
  if (st.boot) return "boot-fallback shown";
  if (OUTSIDE.some((w) => st.h1.startsWith(w))) {
    return `guard page: "${st.h1}"`;
  }
  const path = (h) => h.replace(/[?].*$/, "").replace(/\/$/, "");
  if (path(st.hash) !== path(want)) return `redirected to ${st.hash}`;
  if (st.h1 === "" && st.textLength < 40) return "page is blank";
  return null;
}

/** A touch tap that gives up fast; says what covered the target. */
async function tap(loc) {
  try {
    await loc.tap({ timeout: 2500 });
    return { ok: true, note: "" };
  } catch (e) {
    const m = /<[^\n]*> intercepts pointer events/.exec(e.message);
    return { ok: false, note: m === null ? "tap failed"
      : `tap blocked: ${m[0].slice(0, 110)}` };
  }
}

const dialog = (page) => page.locator("[role=dialog]").first()
  .waitFor({ timeout: 2000 }).catch(() => undefined);

/** Opens the palette or the person menu the way a finger would. */
async function open(page, how) {
  if (how === "palette") {
    const btn = page.getByRole("button", { name: /search/i }).first();
    let note = "";
    if (await btn.isVisible().catch(() => false)) {
      const t = await tap(btn);
      note = t.note;
      if (t.ok) {
        await dialog(page);
        return { how: "touch", note };
      }
    }
    await page.keyboard.press("Control+k");
    await dialog(page);
    return { how: "keyboard", note };
  }
  const who = page.getByRole("button", { name: /Signed in as/ }).first();
  if (!(await who.isVisible().catch(() => false))) {
    return { how: "none", note: "" };
  }
  const t = await tap(who);
  await page.getByRole("menuitemradio").first()
    .waitFor({ timeout: 2000 }).catch(() => undefined);
  return { how: t.ok ? "touch" : "blocked", note: t.note };
}

async function walkRole(ctx, ctxInfo, role, base, shots, log, only) {
  const { device, orientation, lang } = ctxInfo;
  const page = await ctx.newPage();
  const errors = [];
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(`console: ${m.text()}`.slice(0, 200));
  });
  page.on("pageerror", (e) => errors.push(`page: ${e.message}`.slice(0, 200)));
  const out = [];
  let first = true;
  for (const route of ROUTES.filter((r) => only === undefined
    || only.includes(r.id))) {
    const hash = route.hash(role);
    errors.length = 0;
    if (first) {
      await page.goto(`${base}/${hash}`);
      first = false;
    } else {
      await page.evaluate((h) => { location.hash = h; }, hash);
    }
    await page.locator("main h1, h1, [role=alert]").first()
      .waitFor({ timeout: 6000 }).catch(() => undefined);
    await settle(page);
    let opened = { how: "", note: "" };
    if (route.how !== undefined) opened = await open(page, route.how);
    if (route.how !== undefined) await settle(page);
    const m = await page.evaluate(probe, { ...LIMITS,
      covered: route.how === undefined });
    const skip = notMeasured(hash, m.state);
    const rec = { device: device.name, orientation, lang, role,
      route: route.id, hash, opened: opened.how, openNote: opened.note,
      errors: [...errors],
      status: skip === null ? "ok" : "n/a", reason: skip, m };
    const dir = join(shots, configName(device, orientation, lang));
    mkdirSync(dir, { recursive: true });
    rec.shot = join(dir, `${role}-${route.id}.png`);
    await page.screenshot({ path: rec.shot, scale: "css",
      animations: "disabled" }).catch((e) => {
      rec.shot = `FAILED ${e.message}`;
    });
    out.push(rec);
    if (route.how !== undefined) {
      await page.keyboard.press("Escape");
      await page.evaluate(() => { location.hash = "#/home"; });
    }
  }
  log(`  ${role}: ${out.filter((r) => r.status === "ok").length}/` +
    `${out.length} routes measured`);
  await page.close();
  return out;
}

/** One config: a device in an orientation and a language, all seats. */
export async function runConfig(cfg, o) {
  const { device, orientation, lang } = cfg;
  const file = join(o.out, "partial",
    `${configName(device, orientation, lang)}.json`);
  if (o.resume && existsSync(file)) {
    o.log(`${configName(device, orientation, lang)}: done before, kept`);
    return JSON.parse(readFileSync(file, "utf8"));
  }
  o.log(configName(device, orientation, lang));
  const browser = await ENGINES[device.engine].launch(
    { args: device.engine === "chromium" ? ["--disable-dev-shm-usage"] : [] });
  const records = [];
  try {
    for (const role of o.roles) {
      const ctx = await browser.newContext({
        ...deviceOptions(device, orientation),
        locale: lang === "ar" ? "ar-AE" : "en-GB" });
      await ctx.addInitScript(([r, l]) => {
        try {
          localStorage.setItem("signedIn", r);
          localStorage.setItem("opening", "seen");
          if (l === "ar") localStorage.setItem("prefs",
            JSON.stringify({ lang: "ar" }));
        } catch (e) { /* storage blocked */ }
      }, [role, lang]);
      records.push(...await walkRole(ctx, cfg, role, o.base, o.shots, o.log,
        o.routes));
      await ctx.close();
    }
  } finally {
    await browser.close();
  }
  mkdirSync(join(o.out, "partial"), { recursive: true });
  writeFileSync(file, JSON.stringify(records));
  return records;
}

/** Every config, one after the other. */
export async function runMatrix(o) {
  const all = [];
  for (const cfg of o.configs) all.push(...await runConfig(cfg, o));
  return all;
}
