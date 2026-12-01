import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { leakRoutes } from "./leak-routes";
import { scan, type Found } from "./overlap-scan";

/**
 * Control overlaps, cut-off controls, covered controls and nested
 * interactive controls, for every route the seat may open (the nav
 * registry's route lists, kept in step by tests/unit/leak-routes.test.ts)
 * as hr and gm at 1366x768, 1280x720 and 1440x900. The detector is in
 * overlap-scan.ts (its fixture self-tests are overlap-detector.spec.ts).
 *
 * Findings come in two groups: "pill" (the floating context pill is one
 * side) and "other" (everything else). Nested interactive controls are
 * reported in their own kind. The test fails on any finding, in either
 * group: there is no allow list. The pill group reaches zero when the
 * pill is docked in the top bar by the visual-design branch.
 *
 * Output: a per-route count printed for each seat and size, and every
 * finding in e2e-progress/overlap-<seat>-<size>.ndjson (git-ignored).
 *
 * Environment: OVERLAP_ROUTES=<text> walks only the routes that contain
 * the text. OVERLAP_SHOTS=<dir> saves a crop of each finding there.
 */
const ROLES = ["hr", "gm"] as const;
const VIEWPORTS = [
  { width: 1366, height: 768 },
  { width: 1280, height: 720 },
  { width: 1440, height: 900 },
] as const;

/** Time for a route to draw before it is read. */
const SETTLE_MS = 250;
/** One seat and size walks about 550 routes. */
const TIMEOUT_MS = 90 * 60_000;

type Role = typeof ROLES[number];

export interface Hit extends Found {
  role: Role;
  viewport: string;
  route: string;
}

const slug = (s: string): string => s.replace(/[^a-z0-9]+/gi, "-")
  .replace(/^-|-$/g, "").slice(0, 60);

async function open(page: Page, role: Role): Promise<void> {
  await page.addInitScript((r) => {
    try {
      localStorage.setItem("signedIn", r);
      localStorage.setItem("opening", "seen");
    } catch { /* storage blocked: the walk cannot sign in */ }
  }, role);
  await page.goto("/");
  await expect(page.locator("main").first()).toBeAttached();
}

/** One line per finding: group, kind, the two controls, the route. */
const line = (h: Hit): string => `${h.role} ${h.viewport} ${h.route} ` +
  `[${h.group} ${h.kind}] ${h.a} / ${h.b}`;

test.describe("controls keep clear of each other", () => {
  test.beforeEach(({ page: _ }, info) => {
    test.skip(info.project.name !== "desktop", "laptop sizes only");
  });

  for (const role of ROLES) {
    for (const vp of VIEWPORTS) {
      const size = `${vp.width}x${vp.height}`;
      test(`no overlap, cut-off or sticky cover: ${role} ${size}`,
        async ({ page }) => {
          test.setTimeout(TIMEOUT_MS);
          const only = process.env["OVERLAP_ROUTES"] ?? "";
          const shots = process.env["OVERLAP_SHOTS"] ?? "";
          await page.setViewportSize(vp);
          await open(page, role);
          const hits: Hit[] = [];
          const perRoute: string[] = [];
          const routes = leakRoutes()[role] ?? [];
          let visit = 0;
          for (const route of routes) {
            if (only !== "" && !route.includes(only)) continue;
            // A fresh document per route: state from the last route (a
            // hover, a scroll, a transition) must not reach this one.
            visit += 1;
            await page.goto(`/?walk=${visit}${route}`);
            await expect(page.locator("main").first()).toBeAttached();
            // Rows animate in (listMotion); measure them at rest only.
            await page.waitForTimeout(SETTLE_MS);
            // Only finite animations, and never for longer than 1 s (an
            // infinite one never finishes).
            await page.evaluate(() => Promise.race([
              Promise.allSettled(document.getAnimations()
                .filter((a) => a.effect?.getComputedTiming().iterations !==
                  Infinity)
                .map((a) => a.finished)),
              new Promise((done) => setTimeout(done, 1000)),
            ]));
            const found = await page.evaluate(scan);
            if (found.length === 0) continue;
            const n = (g: string, k: string) => found.filter((f) =>
              f.group === g && (k === "" || f.kind === k)).length;
            perRoute.push(`  ${route}: pill ${n("pill", "")}, other ` +
              `${n("other", "")} (nested ${n("other", "nested")})`);
            for (const f of found) {
              const hit: Hit = { ...f, role, viewport: size, route };
              hits.push(hit);
              if (shots !== "") {
                const [l, t, r, b] = f.box;
                await page.evaluate((y) => window.scrollTo(0,
                  Math.max(0, y - 200)), t);
                const sy = await page.evaluate(() => window.scrollY);
                const x = Math.max(0, l - 16);
                const y = Math.max(0, t - sy - 16);
                const width = Math.min(vp.width - x, r - l + 32);
                const height = Math.min(vp.height - y, b - t + 32);
                mkdirSync(shots, { recursive: true });
                await page.screenshot({ path: join(shots,
                  `${role}-${size}-${slug(route)}-${hits.length}.png`),
                  clip: { x, y, width, height } });
              }
            }
          }
          const dir = join(import.meta.dirname, "..", "e2e-progress");
          mkdirSync(dir, { recursive: true });
          // One finding per line: the line-length check reads .json.
          writeFileSync(join(dir, `overlap-${role}-${size}.ndjson`),
            hits.map((h) => JSON.stringify(h)).join("\n") + "\n");
          const count = (g: string): number => hits.filter((h) =>
            h.group === g).length;
          console.log(`overlap ${role} ${size}: pill ${count("pill")}, ` +
            `other ${count("other")}, nested ${hits.filter((h) =>
              h.kind === "nested").length}\n${perRoute.join("\n")}`);
          const other = hits.filter((h) => h.group === "other")
            .map(line);
          const pill = hits.filter((h) => h.group === "pill").map(line);
          expect(hits.length, [
            `OTHER (${other.length}):`, ...other, `PILL (${pill.length}):`,
            ...pill].join("\n")).toBe(0);
        });
    }
  }
});
