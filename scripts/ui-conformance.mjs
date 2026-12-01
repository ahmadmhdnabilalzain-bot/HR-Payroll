#!/usr/bin/env node
/**
 * UI conformance audit (LEDGER 24cr, concept D "Ledger console").
 *
 * Walks every routed screen the navigation registry reaches (the route
 * lists in apps/web/e2e/leak-routes.d, which tests/unit/leak-routes
 * keeps equal to the registry) in a real browser, and reports per
 * screen which D-template rules it keeps.
 *
 * Usage:
 *   node scripts/ui-conformance.mjs                 # print a summary
 *   node scripts/ui-conformance.mjs --md <file>     # write the report
 *   node scripts/ui-conformance.mjs --json <file>   # write per-screen data
 *   node scripts/ui-conformance.mjs --only people,pay  # areas (prefixes)
 *   node scripts/ui-conformance.mjs --hash "#/a,#/b"   # these routes
 *   node scripts/ui-conformance.mjs --list             # failures in words
 *   UI_BASE_URL=http://localhost:4421 ...           # use a running app
 *
 * The browser part is `probe()` in ./ui-conformance-probe.mjs, so the
 * unit test can run the same rules on a rendered fragment.
 */
import { spawn } from "node:child_process";
import { writeFileSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { CHECKS, probe } from "./ui-conformance-probe.mjs";
import { screens, skeletonFindings } from
  "./ui-conformance-static.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const WEB = resolve(HERE, "..", "apps", "web");
const need = createRequire(join(WEB, "package.json"));
const { chromium } = need("@playwright/test");

const args = process.argv.slice(2);
const flag = (n) => {
  const i = args.indexOf(n);
  return i < 0 ? null : args[i + 1] ?? null;
};
const ONLY = flag("--only")?.split(",") ?? null;
/** `--hash "#/a,#/b"`: only these routes (a quick re-check). */
const HASHES = flag("--hash")?.split(",") ?? null;
const MD = flag("--md");
const JSON_OUT = flag("--json");
const PORT = Number(process.env.UI_PORT ?? "4421");
const BASE = process.env.UI_BASE_URL ?? `http://localhost:${PORT}`;

const SEAT_NAME = {
  hr: /^HR manager/, gm: /^General manager/, manager: /^Team manager/,
  employee: /^Employee/, it: /^IT manager/,
  finance_officer: /^Finance officer/, accountant: /^Accountant/,
  pro_coordinator: /^PRO coordinator/, office_admin: /^Office admin/,
  compliance_officer: /^Compliance officer/, fleet_manager: /^Fleet manager/,
  recruiter: /^Recruiter/, branch_manager: /^Branch manager/,
  auditor_readonly: /^Auditor/,
};

/**
 * The area a screen belongs to (the program's twelve): the route-list
 * file that first names it (one file per module), then its path.
 */
const BY_MODULE = [
  ["Performance", /^(people-appraisal|okr)$/],
  ["Hiring", /^(people-hiring|recruiting|hirepol)$/],
  ["Documents and PRO", new RegExp("^(pro|docs|docread|exitdocs|" +
    "people-esign|esign|gexport|people-exit|exit-files)$")],
  ["Finance", /^(ledger|payables|recon|reports-cost|cost)$/],
  ["Time and attendance", new RegExp("^(time|time-finish|shifts|" +
    "clock|absence|leaveadv|planning|reports-planning)$")],
  ["Assets and IT", /^(it|fleet)$/],
  ["Security", /^(setup-access|setup-privacy|privacy|desk-access)$/],
  ["Setup", /^(setup-structure|setup-rules|setup-erp|setup-rule-change)$/],
  ["Operations", new RegExp("^(ops|asks|messages|desk-.*|requests|" +
    "people-requests|sweep.*)$")],
  ["Reports", /^(reports.*|intel.*|verify.*)$/],
  ["Pay", new RegExp("^(pay|payrun|pay-variable|pay-sandbox|otherpay|" +
    "sales-commission|resign)$")],
  ["People", /^(people-.*|warnings|emirati)$/],
  ["Me", /^me.*$/],
];
const BY_PATH = [
  ["Home", /^#\/($|home)/], ["Me", /^#\/me/], ["People", /^#\/people/],
  ["Pay", /^#\/pay/], ["Setup", /^#\/setup/], ["Reports", /^#\/reports/],
  ["Time and attendance", /^#\/time/],
];
const areaOf = (hash, mod) =>
  (BY_MODULE.find(([, re]) => re.test(mod ?? "")) ??
   BY_PATH.find(([, re]) => re.test(hash)) ?? ["Other"])[0];

async function waitFor(url, ms = 90000) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    try {
      if ((await fetch(url)).ok) return;
    } catch { /* not up yet */ }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`no server at ${url}`);
}

async function pickSeat(page, seat) {
  if (SEAT_NAME[seat] === undefined) throw new Error(`no menu seat: ${seat}`);
  await page.getByRole("button", { name: /Signed in as/ }).first().click();
  await page.getByRole("menuitemradio", { name: SEAT_NAME[seat] }).first()
    .click({ timeout: 5000 });
  await page.waitForTimeout(300);
}

async function settle(page) {
  let last = "";
  let same = 0;
  for (let i = 0; i < 150; i++) {
    const sig = await page.evaluate(() => {
      const m = document.querySelector("main");
      const n = m?.querySelectorAll("*").length;
      return `${(m?.innerText ?? "").length}|${n}|`
        + `${m?.querySelector("[aria-busy=true]") != null}`;
    });
    same = sig === last ? same + 1 : 0;
    last = sig;
    if (same >= 8 && !sig.endsWith("true")) return;
    await page.waitForTimeout(80);
  }
}

async function main() {
  let server = null;
  if (process.env.UI_BASE_URL === undefined) {
    server = spawn("pnpm", ["exec", "vite", "--port", String(PORT),
      "--strictPort", "--host", "127.0.0.1"], { cwd: WEB, stdio: "ignore" });
  }
  try {
    await waitFor(BASE);
    const all = screens().filter((s) =>
      (ONLY === null || ONLY.some((o) => areaOf(s.hash, s.module)
        .toLowerCase().startsWith(o.toLowerCase()))) &&
      (HASHES === null || HASHES.includes(s.hash) ||
        HASHES.includes(s.key)));
    const browser = await chromium.launch({
      args: ["--disable-dev-shm-usage"] });
    const out = [];
    const bySeat = new Map();
    for (const s of all) {
      if (!bySeat.has(s.seat)) bySeat.set(s.seat, []);
      bySeat.get(s.seat).push(s);
    }
    for (const [seat, list] of bySeat) {
      const ctx = await browser.newContext({
        viewport: { width: 1440, height: 900 },
        storageState: { cookies: [], origins: [{ origin: BASE,
          localStorage: [{ name: "opening", value: "seen" },
            { name: "signedIn", value: "hr" }] }] },
      });
      const page = await ctx.newPage();
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message.slice(0, 120)));
      await page.goto(BASE);
      await page.getByRole("heading", { level: 1 }).first().waitFor();
      if (seat !== "hr") await pickSeat(page, seat);
      for (const s of list) {
        const before = errors.length;
        await page.evaluate((h) => { location.hash = h; }, s.hash);
        await page.waitForTimeout(60);
        await settle(page);
        const r = await page.evaluate(probe);
        out.push({ ...s, area: areaOf(s.hash, s.module), ...r,
          threw: errors.slice(before)[0] ?? null });
        process.stderr.write(`\r${out.length}/${all.length} ${s.hash}      `);
      }
      await ctx.close();
    }
    await browser.close();
    process.stderr.write("\n");
    report(out);
  } finally {
    server?.kill();
  }
}

function report(out) {
  const failing = (r) => CHECKS.filter((c) => r.checks[c.id] === false);
  const done = out.filter((r) => failing(r).length === 0);
  const lines = [];
  lines.push(`Screens audited: ${out.length}; conforming: ${done.length}; `
    + `non-conforming: ${out.length - done.length}.`);
  const areas = [...new Set(out.map((r) => r.area))];
  lines.push("", "| Area | Screens | Conforming | Non-conforming |",
    "|---|---:|---:|---:|");
  for (const a of areas) {
    const rs = out.filter((r) => r.area === a);
    const ok = rs.filter((r) => failing(r).length === 0).length;
    lines.push(`| ${a} | ${rs.length} | ${ok} | ${rs.length - ok} |`);
  }
  lines.push("", "| Check | Failing screens |", "|---|---:|");
  for (const c of CHECKS) {
    lines.push(`| ${c.label} | ${out.filter((r) => r.checks[c.id] === false)
      .length} |`);
  }
  lines.push("", "## Non-conforming screens", "");
  for (const a of areas) {
    const bad = out.filter((r) => r.area === a && failing(r).length > 0);
    if (bad.length === 0) continue;
    lines.push(`### ${a} (${bad.length})`, "");
    for (const r of bad) {
      lines.push(`- \`${r.key}\` (${r.seat}): ${failing(r).map((c) =>
        c.id).join(", ")}`);
    }
    lines.push("");
  }
  const sk = skeletonFindings();
  lines.push("", `## Loading states without the Skeleton (${sk.length})`, "",
    "A Suspense fallback of null or bare text, read from the source.", "");
  for (const f of sk) lines.push(`- \`${f}\``);
  const text = lines.join("\n");
  if (MD !== null) {
    mkdirSync(dirname(resolve(MD)), { recursive: true });
    writeFileSync(MD, `# UI conformance\n\n${text}\n`);
  }
  if (JSON_OUT !== null) {
    mkdirSync(dirname(resolve(JSON_OUT)), { recursive: true });
    writeFileSync(JSON_OUT, `${JSON.stringify(out, null, 1)}\n`);
  }
  console.log(text.split("\n## Non-conforming")[0]);
  if (args.includes("--list")) {
    for (const r of out.filter((x) => failing(x).length > 0)) {
      const why = failing(r).map((c) => `${c.id}${r.detail[c.id] ===
        undefined ? "" : ` (${r.detail[c.id].slice(0, 2).join("; ")})`}`);
      console.log(`${r.key} [${r.seat}] ${why.join(", ")}`);
    }
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
