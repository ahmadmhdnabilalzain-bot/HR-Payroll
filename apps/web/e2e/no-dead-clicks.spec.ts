import { expect, test, type Page } from "@playwright/test";
import routes from "./leak-routes.json" with { type: "json" };

/**
 * No dead clicks, for every role (laptop). Two blocks.
 *
 * 1. Surfaces: the lists, rows, tabs and buttons the owner named (leave
 *    and time off, My calendar, shifts, attendance, documents to sign,
 *    My documents, payslips, bank and payment records, appraisals, help
 *    steps, the names under "Waiting for a decision", the trend axis,
 *    the IT controls). Each row must reach a live control at its left
 *    and its right, and a real click on the first must change the
 *    page (the hash, a sheet, a toast or a status line).
 * 2. Sweep: signed in as each role (localStorage signedIn), every route
 *    the role may open (leak-routes.json). Anything with a pointer
 *    cursor or `data-rowlink` must answer a real click; a row that
 *    names a person, a list whose other rows are links, and a card in a
 *    set of cards must reach a control. `data-static` marks the few
 *    boxes that are information only.
 */
test.use({ viewport: { width: 1440, height: 900 } });

test.beforeEach(({ page: _ }, info) => {
  test.skip(info.project.name === "phone", "laptop guard");
});

const ROLES = ["hr", "gm", "manager", "employee", "it"] as const;
type R = typeof ROLES[number];

interface Cand { text: string; kind: string; top: string }

const LIVE = "a[href],button,summary,input,select,textarea,label," +
  "[role=link],[role=button],[role=tab],[role=menuitem]," +
  "[role=checkbox],[role=switch],[role=radio],[role=option]," +
  "[tabindex]:not([tabindex='-1']),[data-rowlink],[data-href]";

/** What looks pressable on the page now, and is not reachable. */
async function deadHere(page: Page): Promise<Cand[]> {
  return page.evaluate((LIVE) => {
    const main = document.querySelector("main");
    if (main === null) return [];
    const SKIP = "[data-ghost],[data-static],[role=dialog],h1,h2,h3," +
      "thead,dl,[aria-hidden='true']:not([data-face])";
    const TILE = /(^|_)(card|tile)(_|$)/i;
    const cls = (e: Element): string => {
      const c = e.className as unknown;
      return typeof c === "string" ? c
        : (c as { baseVal?: string } | null)?.baseVal ?? "";
    };
    const say = (e: Element | null): string => e === null ? "null"
      : `${e.tagName.toLowerCase()}.${cls(e).split(/\s+/)[0] ?? ""}`;
    const reach = (e: Element, fx: number):
      { ok: boolean; top: string } | null => {
      (e as HTMLElement).scrollIntoView?.({ block: "center" });
      const r = e.getBoundingClientRect();
      if (r.width < 5 || r.height < 5) return null;
      const st = getComputedStyle(e);
      if (st.visibility === "hidden" || st.display === "none") return null;
      const x = r.left + r.width * fx;
      const y = r.top + r.height / 2;
      if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) return null;
      const top = document.elementFromPoint(x, y);
      const live = top?.closest(LIVE) ?? null;
      const ok = live !== null && !(live as HTMLElement).inert &&
        live.closest("main") !== null;
      return { ok, top: say(top) };
    };
    const words = (e: Element): string =>
      ((e as HTMLElement).innerText ?? "").replace(/\s+/g, " ").trim();
    const out: Cand[] = [];
    const flagged: Element[] = [];
    for (const e of main.querySelectorAll<Element>("*")) {
      if (e.closest(SKIP) !== null || e instanceof SVGElement) continue;
      if (flagged.some((f) => f.contains(e))) continue;
      const t = e.tagName.toLowerCase();
      const text = words(e);
      const pointer = getComputedStyle(e).cursor === "pointer"
        && e.closest("a[href],button,summary,label,select,input")
          === null;
      const sibs = e.parentElement === null ? [] :
        [...e.parentElement.children].filter((c) => c.tagName === e.tagName);
      const mixed = sibs.length > 1 && sibs.some((c) => c !== e &&
        (c.matches(LIVE) || c.querySelector("a[href]") !== null));
      let kind: string | null = null;
      if (pointer || e.hasAttribute("data-rowlink")) kind = "pointer";
      else if ((t === "li" || t === "tr") && text.length > 5
        && e.querySelector(LIVE) === null
        && (e.querySelector("[data-face]") !== null || mixed)) {
        kind = t === "li" ? "list-item" : "table-row";
      } else if ((t === "article" || TILE.test(cls(e)))
        && text.length > 0 && text.length < 160
        && e.querySelector(LIVE) === null && sibs.length > 1) {
        kind = "tile";
      }
      if (kind === null) continue;
      const hit = reach(e, kind === "pointer" ? 0.5 : 0.2);
      if (hit === null || hit.ok) continue;
      if (kind === "pointer") {
        // Claims a click: proven by a real one (see pressPointers).
        e.setAttribute("data-probe", "");
        continue;
      }
      flagged.push(e);
      out.push({ kind, top: hit.top, text: words(e).slice(0, 50) +
        ` <${say(e)}>` });
    }
    scrollTo({ top: 0, behavior: "instant" });
    return out;
  }, LIVE);
}

/** The page's state a click may change: route, sheets, text. */
const stateOf = (page: Page): Promise<string> => page.evaluate(() =>
  `${location.hash}|${document.querySelectorAll(
    "[role=dialog],[role=status],[role=alert],[aria-expanded=true]")
    .length}|${document.body.innerText.length}`);

/** The pointer-cursor elements that are not controls, one per kind. */
const kindsOf = (page: Page): Promise<string[]> => page.evaluate(() => {
  const seen = new Set<string>();
  document.querySelectorAll("[data-probe]").forEach((e) => {
    const c = typeof e.className === "string" ? e.className : "";
    const k = `${e.tagName}.${c.split(/\s+/)[0] ?? ""}`;
    e.setAttribute("data-kind", k);
    seen.add(k);
  });
  return [...seen];
});

async function visit(page: Page, hash: string): Promise<void> {
  await page.evaluate((h) => { location.hash = h.replace(/^#/, ""); }, hash);
  await page.waitForTimeout(150);
  await expect(page.locator("main").first()).toBeVisible();
}

async function press(page: Page, x: ReturnType<Page["locator"]>,
  at = 0.5): Promise<boolean> {
  await x.evaluate((e) => e.scrollIntoView({ block: "center" }));
  const box = await x.boundingBox();
  if (box === null) return false;
  await page.mouse.click(box.x + box.width * at, box.y + box.height / 2);
  return true;
}

/**
 * Elements with a pointer cursor that are not controls: press the
 * first of each kind with a real click; it must change something.
 */
async function pressPointers(page: Page, path: string): Promise<string[]> {
  const bad: string[] = [];
  for (const kind of await kindsOf(page)) {
    const el = page.locator(`[data-kind="${kind}"]`).first();
    const before = await stateOf(page);
    if (!await press(page, el)) continue;
    await page.waitForTimeout(250);
    if (await stateOf(page) === before) {
      bad.push(`${path} | pointer | ${kind} did nothing when pressed`);
    }
    await page.keyboard.press("Escape");
    await visit(page, path);
    await deadHere(page);
    await kindsOf(page);
  }
  return bad;
}

async function signIn(page: Page, role: R): Promise<void> {
  await page.addInitScript((r) => {
    try {
      localStorage.setItem("signedIn", r);
      localStorage.setItem("opening", "seen");
    } catch { /* storage blocked: the spec cannot run */ }
  }, role);
  await page.goto("/");
  await expect(page.locator("main").first()).toBeVisible();
}

const WALL = /outside your view|does not exist/i;

/** Every route a role may open, Home first. */
const pathsOf = (role: R): string[] => {
  const list = (routes as Record<string, string[]>)[role] ?? [];
  return ["#/home", ...list.filter((r) => r !== "#/" && r !== "#/home")];
};

/** The surfaces the owner named: role, page, the rows on it. */
const SURFACES: { role: R; path: string; rows: string; what: string;
  pick?: number }[] = [
  { role: "hr", path: "#/time-off", what: "leave requests",
    rows: "main li[class*='_request_']" },
  { role: "hr", path: "#/time-off/today", what: "attendance rows",
    rows: "main li[class*='_item_'], main li[class*='_person_']" },
  { role: "hr", path: "#/time-off/roster", what: "shifts",
    rows: "main li[class*='_shiftCard_']" },
  { role: "employee", path: "#/me/calendar", what: "my calendar",
    rows: "main ul[class*='history'] li" },
  { role: "employee", path: "#/me/schedule", what: "my shifts",
    rows: "main li[class*='_item_']" },
  { role: "employee", path: "#/me/sign", what: "documents to sign",
    rows: "main li[class*='_paper_']" },
  { role: "employee", path: "#/me/documents", what: "my documents",
    rows: "main li[data-key]" },
  { role: "employee", path: "#/me/payslips", what: "payslip rows",
    rows: "main li[data-key]" },
  { role: "employee", path: "#/people/emp-017/payslip",
    what: "past months", rows: "main li[class*='_month_']", pick: 1 },
  { role: "manager", path: "#/me/payslips", what: "payslip rows",
    rows: "main li[data-key]" },
  { role: "employee", path: "#/me/help", what: "help steps",
    rows: "main article ol li" },
  { role: "hr", path: "#/pay-run/pay", what: "payment records",
    rows: "main table tbody tr" },
  { role: "hr", path: "#/people/growth/appraisals", what: "appraisals",
    rows: "main li[data-key], main table tbody tr" },
  { role: "manager", path: "#/me/team-reviews",
    what: "appraisals", rows: "main li[data-key], main table tbody tr" },
];

test.describe("the surfaces the owner named", () => {
  for (const sf of SURFACES) {
    test(`${sf.role} ${sf.what} (${sf.path})`, async ({ page }) => {
      await signIn(page, sf.role);
      await visit(page, sf.path);
      await page.waitForTimeout(300);
      const rows = page.locator(sf.rows);
      const n = await rows.count();
      expect(n, `no rows at ${sf.path}`).toBeGreaterThan(0);
      const dead = await rows.evaluateAll((els, live) => els
        .slice(0, 12).flatMap((e) => {
          e.scrollIntoView({ block: "center" });
          const r = e.getBoundingClientRect();
          return [0.15, 0.7].flatMap((fx) => {
            const top = document.elementFromPoint(r.left + r.width * fx,
              r.top + r.height / 2);
            return top?.closest(live) === null || top === null
              ? [`${(e as HTMLElement).innerText.replace(/\s+/g, " ")
                .slice(0, 40)} @${String(fx)}`] : [];
          });
        }), LIVE);
      expect(dead, `dead rows on ${sf.what}`).toEqual([]);
      // A real click on the first row opens or changes something.
      const before = await stateOf(page);
      await press(page, rows.nth(sf.pick ?? 0), 0.15);
      await page.waitForTimeout(300);
      expect(await stateOf(page), "the first row did nothing")
        .not.toBe(before);
    });
  }
});

for (const role of ROLES) {
  test(`${role}: nothing that looks pressable is dead`, async ({ page }) => {
    test.setTimeout(420_000);
    await signIn(page, role);
    const seen = new Set<string>();
    const dead: string[] = [];
    for (const path of pathsOf(role)) {
      if (seen.has(path)) continue;
      seen.add(path);
      await visit(page, path);
      const h1 = page.getByRole("heading", { level: 1 }).first();
      if (await h1.count() > 0 && WALL.test(await h1.innerText())) continue;
      for (const c of await deadHere(page)) {
        dead.push(`${path} | ${c.kind} | ${c.text} | under ${c.top}`);
      }
      dead.push(...await pressPointers(page, path));
    }
    // The list is the finding: print it in full when it is not empty.
    expect(dead, `${dead.length} dead\n${dead.join("\n")}`).toEqual([]);
  });

  test(`${role}: a sample of row links opens something`,
    async ({ page }) => {
      test.setTimeout(240_000);
      await signIn(page, role);
      const paths = pathsOf(role);
      const stride = Math.max(1, Math.floor(paths.length / 24));
      const failed: string[] = [];
      for (let i = 0; i < paths.length; i += stride) {
        const path = paths[i] ?? "#/home";
        await visit(page, path);
        const rows = page.locator("main [data-rowlink]");
        const n = await rows.count();
        if (n === 0) continue;
        const before = await stateOf(page);
        if (!await press(page, rows.nth(Math.min(1, n - 1)), 0.15)) {
          continue;
        }
        await page.waitForTimeout(250);
        if (await stateOf(page) === before) {
          failed.push(`${path}: row did nothing`);
        }
      }
      expect(failed).toEqual([]);
    });
}
