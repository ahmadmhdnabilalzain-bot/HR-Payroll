import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { leakRoutes } from "./leak-routes";

/**
 * Control overlaps, cut-off controls and sticky cover (the gate's
 * "overlap" check). For hr and gm at 1366x768, 1280x720 and 1440x900,
 * every route the seat may open (the nav registry's route lists, kept
 * in step by tests/unit/leak-routes.test.ts), it reports:
 *
 *  - overlap: two visible controls (button, link, input, select,
 *    textarea) whose boxes meet by more than 2 px in both directions,
 *    where neither box contains the other and neither is in the other's
 *    DOM subtree;
 *  - cut-off: a control whose box runs past the left or right edge of
 *    the viewport, unless a scrollable ancestor that sits inside the
 *    viewport holds it (the user can reach it by scrolling);
 *  - covered: a control at rest at the top of the page whose box meets
 *    a sticky or fixed element that is not its ancestor.
 *
 * There is no allow list: any hit fails the test. The hits of each
 * seat and size are written to e2e-progress/overlap-<seat>-<size>.json
 * (git-ignored).
 *
 * Environment: OVERLAP_ROUTES=<text> walks only the routes that contain
 * the text (a quick look; the gate walks all of them). OVERLAP_SHOTS=
 * <dir> saves a crop of each hit's box there.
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

/** One finding, as the page reports it (coordinates are the page's). */
interface Found {
  kind: "overlap" | "cut-off" | "covered";
  a: string;
  b: string;
  box: [number, number, number, number];
}

export interface Hit extends Found {
  role: Role;
  viewport: string;
  route: string;
}

/**
 * Runs in the page. It must stay self-contained: Playwright sends the
 * function text, not its closure.
 */
function scan(): Found[] {
  const vw = window.innerWidth;
  window.scrollTo(0, 0);
  const SEL = "button,a[href],input:not([type=hidden]),select,textarea";
  type Box = { el: Element; r: DOMRect; label: string };
  const shown = (e: Element): boolean => {
    const cv = (e as HTMLElement).checkVisibility;
    return typeof cv === "function"
      ? cv.call(e, { visibilityProperty: true, opacityProperty: true })
      : true;
  };
  const words = (e: Element): string => {
    const h = e as HTMLElement;
    const raw = e.getAttribute("aria-label") ?? h.innerText ??
      e.getAttribute("value") ?? e.getAttribute("name") ?? "";
    return raw.replace(/\s+/g, " ").trim().slice(0, 40);
  };
  const controls: Box[] = [];
  for (const el of Array.from(document.querySelectorAll(SEL))) {
    if (!shown(el)) continue;
    if (el.closest("[inert],[aria-hidden='true']") !== null) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) continue;
    controls.push({ el, r, label: `${el.tagName.toLowerCase()} ` +
      `"${words(el)}"` });
  }
  const inside = (a: DOMRect, b: DOMRect): boolean =>
    a.left - 0.5 <= b.left && a.top - 0.5 <= b.top &&
    a.right + 0.5 >= b.right && a.bottom + 0.5 >= b.bottom;
  const meet = (a: DOMRect, b: DOMRect): [number, number] => [
    Math.min(a.right, b.right) - Math.max(a.left, b.left),
    Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top),
  ];
  const union = (a: DOMRect, b: DOMRect): [number, number, number,
    number] => [Math.min(a.left, b.left), Math.min(a.top, b.top),
    Math.max(a.right, b.right), Math.max(a.bottom, b.bottom)];
  const out: Found[] = [];

  for (let i = 0; i < controls.length; i++) {
    for (let j = i + 1; j < controls.length; j++) {
      const A = controls[i]!;
      const B = controls[j]!;
      if (A.el.contains(B.el) || B.el.contains(A.el)) continue;
      const [w, h] = meet(A.r, B.r);
      if (w <= 2 || h <= 2) continue;
      if (inside(A.r, B.r) || inside(B.r, A.r)) continue;
      out.push({ kind: "overlap", a: A.label, b: B.label,
        box: union(A.r, B.r) });
    }
  }

  for (const c of controls) {
    if (c.r.left >= -0.5 && c.r.right <= vw + 0.5) continue;
    let held = false;
    for (let s = c.el.parentElement; s !== null; s = s.parentElement) {
      if (!/(auto|scroll)/.test(getComputedStyle(s).overflowX)) continue;
      const sr = s.getBoundingClientRect();
      if (sr.left >= -0.5 && sr.right <= vw + 0.5) { held = true; break; }
    }
    if (!held) {
      out.push({ kind: "cut-off", a: c.label, b: "viewport edge",
        box: [c.r.left, c.r.top, c.r.right, c.r.bottom] });
    }
  }

  const stuck: Element[] = Array.from(document.querySelectorAll("*"))
    .filter((e) => {
      const p = getComputedStyle(e).position;
      return (p === "sticky" || p === "fixed") && shown(e) &&
        e.getBoundingClientRect().height > 0;
    });
  for (const c of controls) {
    for (const s of stuck) {
      if (s.contains(c.el) || c.el.contains(s)) continue;
      const sr = s.getBoundingClientRect();
      const [w, h] = meet(c.r, sr);
      if (w <= 2 || h <= 2) continue;
      out.push({ kind: "covered", a: c.label,
        b: `${s.tagName.toLowerCase()} (sticky or fixed)`,
        box: union(c.r, sr) });
    }
  }
  return out;
}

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

const slug = (s: string): string => s.replace(/[^a-z0-9]+/gi, "-")
  .replace(/^-|-$/g, "").slice(0, 60);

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
          const routes = leakRoutes()[role] ?? [];
          for (const route of routes) {
            if (only !== "" && !route.includes(only)) continue;
            await page.evaluate((r) => { location.hash = r; }, route);
            await expect(page.locator("main").first()).toBeAttached();
            await page.waitForTimeout(SETTLE_MS);
            const found = await page.evaluate(scan);
            for (const f of found) {
              const hit: Hit = { ...f, role, viewport: size, route };
              hits.push(hit);
              if (shots !== "") {
                const [l, t, r, b] = f.box;
                const x = Math.max(0, l - 16);
                const y = Math.max(0, t - 16);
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
          writeFileSync(join(dir, `overlap-${role}-${size}.json`),
            JSON.stringify(hits, null, 2));
          const text = hits.map((h) => `${h.role} ${h.viewport} ` +
            `${h.route} ${h.kind}: ${h.a} / ${h.b}`).join("\n");
          expect(hits.length, text).toBe(0);
        });
    }
  }
});
