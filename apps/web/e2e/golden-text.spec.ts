import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { leakRoutes } from "./leak-routes";

/** The group screens exist only while Group view is on (off by
 * default), so the default story's walk leaves them out. */
const routes = Object.fromEntries(Object.entries(leakRoutes()).map(
  ([role, list]) => [role, list.filter((r) => !r.startsWith("#/entities"))]));

/**
 * The Zarqan golden text (tenant-configuration spec, test T6): the text
 * every route of the demo bank shows, for the roles below, kept in
 * `e2e/golden/<role>.golden.txt`. A change to a word the bank sees fails
 * here until the diff is reviewed and the file rewritten on purpose:
 *
 *   GOLDEN_WRITE=1 E2E_BASE_URL=http://localhost:4331 \
 *     pnpm exec playwright test e2e/golden-text.spec.ts --project=desktop
 *
 * The planned changes (WPS wording for the bank) are listed in
 * docs/specs/2026-11-29-tenant-configuration.md, step 9, and in the
 * commit that rewrote the file.
 */
const ROLES = ["hr", "gm"] as const;
type Role = (typeof ROLES)[number];
const ROLE_NAME: Record<Role, RegExp> = {
  hr: /^HR manager/, gm: /^General manager/,
};
/** GOLDEN_DIR writes or reads somewhere else (to compare two builds). */
const DIR = process.env["GOLDEN_DIR"] ?? join(import.meta.dirname, "golden");

/** (document.title is left out: a page that sets none keeps the title of
 * the route before it, so it depends on the walk order, not on words.) */
async function visibleText(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const out: string[] = [document.body.innerText];
    const attrs = ["aria-label", "title", "alt", "placeholder"];
    for (const el of document.querySelectorAll("*")) {
      for (const a of attrs) {
        const v = el.getAttribute(a);
        if (v) out.push(`[${a}] ${v}`);
      }
    }
    return out;
  });
}

async function pickRole(page: Page, role: Role): Promise<void> {
  if (role === "hr") return;
  await page.getByRole("button", { name: /Signed in as/ }).click();
  await page.getByRole("menuitemradio", { name: ROLE_NAME[role] }).first()
    .click({ timeout: 5000 });
}

/** Read the page until it has been the same for three reads in a row
 * and no request is in flight (a route's code may still be loading), so
 * a slow machine gives the same text as a fast one. */
async function settled(page: Page, pending: () => number):
  Promise<string[]> {
  let last = "";
  let same = 0;
  let now: string[] = [];
  for (let i = 0; i < 100; i++) {
    await page.waitForTimeout(100);
    now = await visibleText(page);
    const key = JSON.stringify(now);
    same = key === last && pending() === 0 ? same + 1 : 0;
    if (same >= 3) return now;
    last = key;
  }
  return now;
}

/** Lines of text, sorted and de-duplicated per route, so a change in
 * layout order is not a change in words. */
function lines(parts: string[]): string[] {
  const set = new Set<string>();
  for (const p of parts) {
    for (const l of p.split("\n")) {
      const t = l.replace(/\s+/g, " ").trim();
      if (t !== "") set.add(t);
    }
  }
  return [...set].sort();
}

for (const role of ROLES) {
  test(`the demo bank's text is unchanged: ${role}`, async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "1440 x 900 only");
    test.setTimeout(600_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");
    await page.getByRole("heading", { level: 1 }).waitFor();
    await pickRole(page, role);
    let inflight = 0;
    page.on("request", () => { inflight += 1; });
    page.on("requestfinished", () => { inflight -= 1; });
    page.on("requestfailed", () => { inflight -= 1; });
    const out: string[] = [];
    for (const hash of routes[role] ?? []) {
      await page.evaluate((h) => { location.hash = h; }, hash);
      out.push(`## ${hash}`, ...lines(await settled(page, () => inflight)));
    }
    const text = out.join("\n") + "\n";
    const file = join(DIR, `${role}.golden.txt`);
    if (process.env["GOLDEN_WRITE"] === "1") {
      mkdirSync(dirname(file), { recursive: true });
      writeFileSync(file, text);
      return;
    }
    expect(existsSync(file), `missing ${file}`).toBe(true);
    const want = readFileSync(file, "utf8").split("\n");
    const got = text.split("\n");
    const diff = got.filter((l) => !want.includes(l)).slice(0, 20);
    const gone = want.filter((l) => !got.includes(l)).slice(0, 20);
    expect({ added: diff, removed: gone }).toEqual({ added: [],
      removed: [] });
    expect(got.length).toBe(want.length);
  });
}
