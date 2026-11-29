import { join } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { leakRoutes } from "./leak-routes";
import { chunks, digest, passedKeys, PROGRESS_DIR, record }
  from "./progress";

/**
 * No blank page anywhere: for each company (the demo bank, then
 * `?tenant=najma`, `mirsal`, `elnilein`) and each seat, every route the
 * seat may open (e2e/leak-routes.d, e2e/leak-routes.t) must draw
 * visible content: a main region with a heading and words, or a wall
 * that says in words why the page is not theirs. A page that stays
 * empty, shows only a loading mark, or throws while drawing fails.
 *
 * Like the fail-open walk, it runs in chunks of BLANK_CHUNK routes
 * (default 40), each its own test with its own page, and keeps a
 * progress file; BLANK_RESUME=1 skips the chunks that passed.
 * BLANK_SIZES (default 1280x800) is a comma list of WxH; BLANK_ROLES
 * and BLANK_ROUTES (a cap per seat) narrow a run.
 * Plan: docs/verification/2026-11-29-scenario-plan.md.
 */
const CHUNK = Number(process.env["BLANK_CHUNK"] ?? "40");
const SIZES = (process.env["BLANK_SIZES"] ?? "1280x800").split(",")
  .map((s) => s.split("x").map(Number) as [number, number]);
const CAP = Number(process.env["BLANK_ROUTES"] ?? "100000");
const ONLY = process.env["BLANK_ROLES"]?.split(",");
const PROGRESS = process.env["BLANK_PROGRESS"] ??
  join(PROGRESS_DIR, "blank.jsonl");
const passed = process.env["BLANK_RESUME"] === "1" ? passedKeys(PROGRESS)
  : new Set<string>();

const ALL_ROLES = ["hr", "gm", "manager", "employee", "it",
  "finance_officer", "accountant", "pro_coordinator", "office_admin",
  "compliance_officer", "fleet_manager", "recruiter", "branch_manager",
  "auditor_readonly"] as const;
type Role = (typeof ALL_ROLES)[number];
const ROLE_NAME: Record<Role, RegExp> = {
  hr: /^HR manager/, gm: /^General manager/, manager: /^Team manager/,
  employee: /^Employee/, it: /^IT manager/,
  finance_officer: /^Finance officer/, accountant: /^Accountant/,
  pro_coordinator: /^PRO coordinator/, office_admin: /^Office admin/,
  compliance_officer: /^Compliance officer/, fleet_manager: /^Fleet manager/,
  recruiter: /^Recruiter/, branch_manager: /^Branch manager/,
  auditor_readonly: /^Auditor/,
};

/** The companies; the role menu offers all fourteen seats in each. */
const COMPANIES: { label: string; tenant: string | null;
  roles: readonly Role[] }[] = [
  { label: "bank", tenant: null, roles: ALL_ROLES },
  { label: "najma", tenant: "najma", roles: ALL_ROLES },
  { label: "mirsal", tenant: "mirsal", roles: ALL_ROLES },
  { label: "elnilein", tenant: "elnilein", roles: ALL_ROLES },
];

interface Probe {
  hasMain: boolean;
  words: number;
  height: number;
  heading: boolean;
  busy: boolean;
  visible: number;
  sig: string;
}

/** What a person would see in the page body right now. */
function probe(page: Page): Promise<Probe> {
  return page.evaluate(() => {
    const m = document.querySelector("main");
    const text = (m?.innerText ?? "").trim();
    const box = m?.getBoundingClientRect();
    let visible = 0;
    for (const el of m?.querySelectorAll("*") ?? []) {
      const r = el.getBoundingClientRect();
      if (r.width >= 4 && r.height >= 4 &&
        getComputedStyle(el).visibility === "visible") visible++;
    }
    return {
      hasMain: m !== null,
      words: text === "" ? 0 : text.split(/\s+/).length,
      height: box?.height ?? 0,
      heading: m?.querySelector("h1, h2, [role=heading]") != null,
      busy: m?.querySelector("[aria-busy=true]") != null ||
        m?.getAttribute("aria-busy") === "true",
      visible,
      sig: text.slice(0, 60),
    };
  });
}

/** Why a probe is a blank page, or null when it is not. */
function blankReason(p: Probe): string | null {
  if (!p.hasMain) return "no main region";
  if (p.height < 40) return `main is ${Math.round(p.height)} px tall`;
  if (p.words < 4) return `only ${p.words} word(s)`;
  if (!p.heading) return "no heading";
  if (p.visible < 3) return `only ${p.visible} visible element(s)`;
  if (p.busy) return "still loading";
  return null;
}

/** Counts the requests in flight (a route's code may still load). */
function track(page: Page): () => number {
  let n = 0;
  page.on("request", () => { n++; });
  page.on("requestfinished", () => { n--; });
  page.on("requestfailed", () => { n--; });
  return () => n;
}

/**
 * Waits until the page has stopped changing (the body text the same on
 * three reads in a row and no request in flight), so the probe never
 * reads the route before; then says why it is blank, or null.
 */
async function drawn(page: Page, pending: () => number = () => 0):
  Promise<string | null> {
  let last = "";
  let same = 0;
  for (let i = 0; i < 80; i++) {
    const p = await probe(page);
    const sig = `${p.words}|${Math.round(p.height)}|${p.visible}|${p.sig}`;
    same = sig === last && pending() === 0 ? same + 1 : 0;
    last = sig;
    if (same >= 3) return blankReason(p);
    await page.waitForTimeout(100);
  }
  const why = blankReason(await probe(page)) ?? "drawn";
  return `never settled in 8 s (${why})`;
}

async function pickRole(page: Page, role: Role): Promise<void> {
  await page.getByRole("button", { name: /Signed in as/ }).first().click();
  await page.getByRole("menuitemradio", { name: ROLE_NAME[role] }).first()
    .click({ timeout: 5000 });
  await page.waitForTimeout(300);
}

async function walk(page: Page, tenant: string | null, role: Role,
  w: number, h: number, list: readonly string[]): Promise<string[]> {
  const errors: string[] = [];
  const pending = track(page);
  page.on("pageerror", (e) => errors.push(e.message.slice(0, 120)));
  await page.setViewportSize({ width: w, height: h });
  await page.goto(tenant === null ? "/" : `/?tenant=${tenant}`);
  await page.getByRole("heading", { level: 1 }).first().waitFor();
  if (role !== "hr") await pickRole(page, role);
  const bad: string[] = [];
  for (const hash of list) {
    const before = errors.length;
    await page.evaluate((x) => { location.hash = x; }, hash);
    await page.waitForTimeout(80);
    const why = await drawn(page, pending);
    const thrown = errors.slice(before);
    if (why !== null) bad.push(`${hash}: blank (${why})`);
    if (thrown.length > 0) bad.push(`${hash}: threw ${thrown[0]}`);
  }
  return bad;
}

for (const { label, tenant, roles } of COMPANIES) {
  const routes = leakRoutes(tenant);
  for (const [w, h] of SIZES) {
    for (const role of roles) {
      if (ONLY !== undefined && !ONLY.includes(role)) continue;
      const all = (routes[role] ?? []).slice(0, CAP);
      const parts = chunks(all, CHUNK);
      parts.forEach((list, i) => {
        const key = `${label}:${role}:${w}x${h}:${i}:${digest(list)}`;
        test(`no blank page: ${label}, ${role} ${w}x${h} ` +
          `part ${i + 1} of ${parts.length}`, async ({ page }, info) => {
          test.skip(info.project.name !== "desktop", "sizes set here");
          test.skip(passed.has(key), "passed already (progress file)");
          test.setTimeout(900_000);
          let bad: string[] = [];
          let ok = false;
          try {
            bad = await walk(page, tenant, role, w, h, list);
            expect(bad, `${label} ${role} ${w}x${h}`).toEqual([]);
            ok = true;
          } finally {
            record(PROGRESS, { key, status: ok ? "passed" : "failed",
              routes: list.length, findings: bad.slice(0, 20),
              at: new Date().toISOString() });
          }
        });
      });
    }
  }
}

test("no blank page: bank, control: an empty page is flagged",
  async ({ page }) => {
    // The detector must see what it is for: an empty main, a main with
    // no heading, and a page still loading are blank; a real page is not.
    const body = "<p>one two three</p><p>four five six</p><p>seven</p>";
    const set = (html: string): Promise<void> => page.setContent(html);
    await set("<main></main>");
    expect(await drawn(page)).not.toBeNull();
    await set(`<main style="min-height:80px">${body}</main>`);
    expect(await drawn(page)).toBe("no heading");
    await set(`<main aria-busy="true" style="min-height:80px">` +
      `<h1>Pay</h1>${body}</main>`);
    expect(await drawn(page)).toBe("still loading");
    await set(`<main style="min-height:80px"><h1>Pay run</h1>${body}` +
      `<button>Next</button></main>`);
    expect(await drawn(page)).toBeNull();
  });

test("no blank page: bank, control: the real app, emptied, is flagged",
  async ({ page }) => {
    // The same page the walk reads, with its content taken away.
    await page.goto("/");
    await page.getByRole("heading", { level: 1 }).first().waitFor();
    expect(await drawn(page, track(page))).toBeNull();
    await page.evaluate(() => document.querySelector("main")!
      .replaceChildren());
    expect(await drawn(page)).not.toBeNull();
    await page.goto("/");
    await page.getByRole("heading", { level: 1 }).first().waitFor();
    await page.addStyleTag({ content: "main { display: none }" });
    expect(await drawn(page)).toBe("main is 0 px tall");
  });
