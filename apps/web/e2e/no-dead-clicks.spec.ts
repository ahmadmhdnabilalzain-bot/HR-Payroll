import { expect, test, type Page } from "@playwright/test";
import { leakRoutes } from "./leak-routes";
import { shardsOf } from "./shards";

const routes = leakRoutes();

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
 *    the role may open (leak-routes.d). Anything with a pointer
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
      "thead,dl,nav,[aria-hidden='true']:not([data-face])";
    // A container card (data-static-self) is skipped alone: its
    // descendants are walked below, as before.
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
      if (e.hasAttribute("data-static-self")) continue;
      if (flagged.some((f) => f.contains(e))) continue;
      const t = e.tagName.toLowerCase();
      const text = words(e);
      // A pointer a child only inherits from a row link is the row's.
      const pointer = getComputedStyle(e).cursor === "pointer"
        && e.closest("a[href],button,summary,label,select,input")
          === null && (e.parentElement === null ||
          getComputedStyle(e.parentElement).cursor !== "pointer");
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

/**
 * Self-tests: the detector proves itself on fixture pages before the
 * walks trust it. A container card (data-static-self) is skipped
 * alone; a data-static box is skipped with everything inside it.
 */
const ROWS = (attr: string): string =>
  `<main><section ${attr}><ul>` +
  `<li><a href="#/swap/1">Swap one, open</a></li>` +
  "<li>Withdraw row that opens nothing</li>" +
  "</ul></section></main>";
const CARD = (attr: string): string =>
  `<main><div class="card_x" ${attr}>Withdraw hint, no control</div>` +
  '<div class="card_x">Other card, no control</div></main>';
const reportedText = (found: Cand[], text: string): boolean =>
  found.some((c) => c.text.includes(text));

test.describe("self-test: the dead-click check", () => {
  test("self-test: a dead row inside a container card is reported",
    async ({ page }) => {
      await page.setContent(ROWS("data-static-self"));
      const found = await deadHere(page);
      expect(reportedText(found, "Withdraw row"),
        JSON.stringify(found)).toBe(true);
    });

  test("self-test: a container card itself is not reported",
    async ({ page }) => {
      await page.setContent(CARD("data-static-self"));
      expect(reportedText(await deadHere(page), "Withdraw hint"))
        .toBe(false);
      // The same box without the mark is reported: the fixture works.
      await page.setContent(CARD(""));
      expect(reportedText(await deadHere(page), "Withdraw hint"))
        .toBe(true);
    });

  test("self-test: a dead row inside a data-static card stays exempt",
    async ({ page }) => {
      await page.setContent(ROWS("data-static"));
      expect(reportedText(await deadHere(page), "Withdraw row"))
        .toBe(false);
      // The same rows without the mark are reported.
      await page.setContent(ROWS(""));
      expect(reportedText(await deadHere(page), "Withdraw row"))
        .toBe(true);
    });
});

/** The page's state a click may change: route, sheets, text. */
const stateOf = (page: Page): Promise<string> => page.evaluate(() =>
  `${location.hash}|${document.querySelectorAll(
    "[role=dialog],[role=status],[role=alert],[aria-expanded=true]")
    .length}|${document.body.innerText.length}|${[...document
    .querySelectorAll("[aria-pressed=true],[aria-selected=true]," +
      "[aria-current]")].map((e) => e.textContent).join(",")}`);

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

async function signIn(page: Page, role: R,
  tenant: Tenant = null): Promise<void> {
  await page.addInitScript((r) => {
    try {
      localStorage.setItem("signedIn", r);
      localStorage.setItem("opening", "seen");
    } catch { /* storage blocked: the spec cannot run */ }
  }, role);
  await page.goto(tenant === null ? "/" : `/?tenant=${tenant}`);
  await expect(page.locator("main").first()).toBeVisible();
}

/**
 * The bank is the default pass; the insurer and the contractor get the
 * same sweeps (`?tenant=najma`, `?tenant=mirsal`,
 * `?tenant=elnilein`): their own people,
 * their own modules, and no link to a module they do not have. A page
 * that says "not on for your company" counts as a wall: nothing the
 * company is shown may lead there.
 */
type Tenant = null | "najma" | "mirsal" | "elnilein";
const TENANTS: readonly Tenant[] = [null, "najma", "mirsal",
  "elnilein"];
const PAIRS = TENANTS.flatMap((tenant) => ROLES.map((role) =>
  [tenant, role] as const));
const who = (tenant: Tenant, role: R): string =>
  tenant === null ? role : `${tenant}, ${role}`;

const WALL = /outside your view|does not exist|not found|not on for your/i;

/** The page's own words when it is a wall or a missing page, else null. */
async function wallOf(page: Page): Promise<string | null> {
  const h1 = page.getByRole("heading", { level: 1 }).first();
  if (await h1.count() === 0) return null;
  const text = await h1.innerText();
  return WALL.test(text) ? text : null;
}

/**
 * Findings carried to the next round, by page (LEDGER 25): each is a
 * real row with no page of its own to open yet. Anything else found
 * on these pages, or anywhere, still fails.
 */
const CARRIED: { path: string; text: RegExp; why: string }[] = [
  { path: "#/people/verify/intake", text: /scan-0412/,
    why: "a scan from an unknown sender has no record yet" },
  { path: "#/me/hr-requests", text: /Air ticket|Letter/,
    why: "travel and letter rows have no record page (item pages)" },
];

/** Every route a role may open, Home first: the default tenant's list,
 * or, for a tenant pass, that tenant's own (e2e/leak-routes.t). */
const pathsOf = (role: R, tenant: Tenant = null): string[] => {
  const all = tenant === null ? routes : leakRoutes(tenant);
  const list = (all as Record<string, string[]>)[role] ?? [];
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
  // The cycle's Reviews tab (the appraisals page is the cycle overview).
  { role: "hr", path: "#/people/growth/appraisals/cyc-2026-q4/reviews",
    what: "appraisals", rows: "main ul li[class*='_row_']" },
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
      expect(await wallOf(page), "the first row opens a wall").toBeNull();
    });
  }
});

/**
 * Chart marks (HR and the GM): every drawn mark (`data-mark`) answers
 * the pointer: a tooltip (a title on it, inside it or on its box) or a
 * link around it. Checked on every page of the role that draws one.
 */
for (const role of ["hr", "gm"] as const) {
  test(`${role}: chart marks have a tooltip or a link`, async ({ page }) => {
    test.setTimeout(240_000);
    await signIn(page, role);
    const bare: string[] = [];
    for (const path of pathsOf(role)) {
      await visit(page, path);
      await page.waitForTimeout(150);
      const found = await page.evaluate(() => [...document
        .querySelectorAll("main [data-mark]")].filter((e) =>
        e.closest("a[href],[data-rowlink],[data-href],button,[title]") ===
          null && e.querySelector("title") === null &&
          e.getAttribute("title") === null).length);
      if (found > 0) bare.push(`${path}: ${found} marks without one`);
    }
    expect(bare).toEqual([]);
  });
}

/**
 * IT: the controls the audit found dead (audit chain "Check again",
 * the Jobs, KPI Library and Auditor access tabs, ERP regions, GL and
 * Teams "Test connection"). On IT's Home, Setup and audit pages every
 * tab and button is pressed once; each must change the page (a tab, a
 * sheet, a toast, a status line, the route).
 */
test("it: tabs and buttons do something", async ({ page }) => {
  test.setTimeout(300_000);
  await signIn(page, "it");
  // Files and the print sheet leave the page; a selected tab or filter
  // is where the page already is.
  const skip = new RegExp("delete|remove|revoke|reset|clear|restore|" +
    "sign out|download|print|pdf", "i");
  const bad: string[] = [];
  const area = /^#\/(home|setup|reports\/(audit|it-dash))/;
  const paths = pathsOf("it").filter((r) => area.test(r));
  for (const path of paths) {
    await visit(page, path);
    await page.waitForTimeout(200);
    const names = await page.locator("main button:visible, " +
      "main [role=tab]:visible").evaluateAll((els) => els
      .filter((e) => !(e as HTMLButtonElement).disabled &&
        e.getAttribute("aria-disabled") !== "true" &&
        e.getAttribute("aria-selected") !== "true" &&
        e.getAttribute("aria-pressed") !== "true" &&
        e.getAttribute("aria-current") === null &&
        e.closest("[role=dialog]") === null)
      .map((e) => (e.textContent ?? "").replace(/\s+/g, " ").trim() ||
        e.getAttribute("aria-label") || "").slice(0, 12));
    for (const name of [...new Set(names)]) {
      if (name === "" || skip.test(name)) continue;
      const el = page.locator("main button:visible, main [role=tab]:visible")
        .filter({ hasText: name }).first();
      if (await el.count() === 0) continue;
      const before = await stateOf(page);
      if (!await press(page, el)) continue;
      // A busy machine: give the answer time to land.
      await expect.poll(() => stateOf(page), { timeout: 1500 })
        .not.toBe(before).catch(() => undefined);
      if (await stateOf(page) === before) {
        bad.push(`${path} | "${name}" did nothing when pressed`);
      }
      await page.keyboard.press("Escape");
      await visit(page, path);
    }
  }
  expect(bad, `${bad.length} dead\n${bad.join("\n")}`).toEqual([]);
});

/**
 * Home: every count, status, name, chip and figure (the parts of a
 * tile, not only its title) reaches a control at its centre. The same
 * test as no-dead-home, for all five roles.
 */
for (const [tenant, role] of PAIRS) {
  test(`${who(tenant, role)}: Home counts, names and statuses open something`,
    async ({ page }) => {
      await signIn(page, role, tenant);
      await visit(page, "#/home");
      await page.waitForTimeout(600);
      const dead = await page.evaluate((live) => {
        const main = document.querySelector("main");
        if (main === null) return [];
        const KW = new RegExp("(^|_)(status|count|figure|who|name|face|" +
          "kpi|days|chip|unit|worst|facts|sub|doc|when|more|value)(_|$)",
        "i");
        const COUNT = /^\s*\d[\d,.]*\+?\s+[A-Za-z][\w\s,.'-]{1,40}$/;
        const cls = (e: Element): string => {
          const c = e.className as unknown;
          return typeof c === "string" ? c : "";
        };
        const out: string[] = [];
        for (const e of main.querySelectorAll<HTMLElement>("*")) {
          if (e.closest("h1,h2,h3,[data-static],[role=dialog],svg," +
            "[data-ghost]") !== null) continue;
          if (e.closest("[aria-hidden='true']") !== null &&
            !e.hasAttribute("data-face")) continue;
          if (e.querySelector(live) !== null) continue;
          const text = e.innerText?.trim() ?? "";
          const is = text !== "" && text.length < 120 && (
            KW.test(cls(e)) || (e.children.length === 0 && COUNT.test(text))
            || e.hasAttribute("data-face"));
          if (!is) continue;
          e.scrollIntoView({ block: "center" });
          const r = e.getBoundingClientRect();
          if (r.width < 5 || r.height < 5) continue;
          const top = document.elementFromPoint(r.left + r.width / 2,
            r.top + r.height / 2);
          if (top?.closest(live) === null || top === null) {
            out.push(`${text.replace(/\s+/g, " ").slice(0, 40)} <${
              e.tagName.toLowerCase()}.${cls(e).split(" ")[0] ?? ""}>`);
          }
        }
        return out;
      }, LIVE);
      expect(dead, `${dead.length} dead on Home`).toEqual([]);
    });
}

/** One shard per section, each on a fresh page (e2e/shards.ts). */
const SHARDS = PAIRS.map(([tenant, role]) =>
  ({ tenant, role, shards: shardsOf(pathsOf(role, tenant)) }));

for (const { tenant, role, shards } of SHARDS) {
 for (const sh of shards) {
  test(`${who(tenant, role)}: nothing that looks pressable is dead ` +
    `[${sh.name}]`, async ({ page }) => {
    test.setTimeout(420_000);
    await signIn(page, role, tenant);
    const seen = new Set<string>();
    const dead: string[] = [];
    for (const path of sh.paths) {
      if (seen.has(path)) continue;
      seen.add(path);
      await visit(page, path);
      const h1 = page.getByRole("heading", { level: 1 }).first();
      if (await h1.count() > 0 && WALL.test(await h1.innerText())) continue;
      for (const c of await deadHere(page)) {
        const line = `${c.kind} | ${c.text}`;
        if (CARRIED.some((x) => x.path === path && x.text.test(line))) {
          continue;
        }
        dead.push(`${path} | ${c.kind} | ${c.text} | under ${c.top}`);
      }
      dead.push(...await pressPointers(page, path));
    }
    // The list is the finding: print it in full when it is not empty.
    expect(dead, `${dead.length} dead\n${dead.join("\n")}`).toEqual([]);
  });

  test(`${who(tenant, role)}: a sample of row links opens something ` +
    `[${sh.name}]`, async ({ page }) => {
      test.setTimeout(240_000);
      await signIn(page, role, tenant);
      const paths = sh.paths;
      const stride = Math.max(1, Math.floor(paths.length / 6));
      const failed: string[] = [];
      for (let i = 0; i < paths.length; i += stride) {
        const path = paths[i] ?? "#/home";
        await visit(page, path);
        // Choosing the chosen segment again changes nothing: skip it.
        const rows = page.locator(
          "main [data-rowlink]:not([aria-pressed='true'])");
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
        const wall = await wallOf(page);
        if (wall !== null) failed.push(`${path}: row opens "${wall}"`);
      }
      expect(failed).toEqual([]);
    });

  // Every link the role is shown opens a real page, not a wall.
  test(`${who(tenant, role)}: every link on the role's pages opens a ` +
    `page [${sh.name}]`, async ({ page }) => {
      test.setTimeout(420_000);
      await signIn(page, role, tenant);
      const found = new Map<string, string>();
      for (const path of sh.paths) {
        await visit(page, path);
        const hrefs = await page.evaluate(() => [...document
          .querySelectorAll("main a[href^='#/'],main [data-href^='#/']")]
          .map((e) => e.getAttribute("href") ??
            e.getAttribute("data-href") ?? ""));
        for (const h of hrefs) if (!found.has(h)) found.set(h, path);
      }
      const bad: string[] = [];
      for (const [href, from] of found) {
        await visit(page, href);
        const wall = await wallOf(page);
        if (wall !== null) bad.push(`${from} -> ${href}: "${wall}"`);
      }
      expect(bad, `${bad.length} of ${found.size} links\n${bad.join("\n")}`)
        .toEqual([]);
    });
 }

 {

  // The bell and Notices: every item is a link to a real page (short).
  test(`${who(tenant, role)}: the bell and Notices open real pages`,
    async ({ page }) => {
      test.setTimeout(240_000);
      await signIn(page, role, tenant);
      await visit(page, "#/home");
      const bell = page.getByRole("button", { name: /^Notifications/ })
        .first();
      const sheet = page.getByRole("dialog", { name: "Notifications" });
      const items = async () => {
        await bell.click();
        await expect(sheet).toBeVisible();
        await expect(sheet.locator("li:not(:has(a[href]))")).toHaveCount(0);
        return sheet.locator("li a[href]");
      };
      // Each item by its address (opening one may mark it read).
      const hrefs = await (await items()).evaluateAll((els) => els
        .map((e) => e.getAttribute("href") ?? ""));
      expect(hrefs.length).toBeGreaterThan(0);
      await page.keyboard.press("Escape");
      const bad: string[] = [];
      for (const href of new Set(hrefs)) {
        await visit(page, "#/home");
        const a = (await items()).and(page.locator(`[href="${href}"]`))
          .first();
        if (await a.count() === 0) continue;
        await a.click();
        await page.waitForTimeout(250);
        const wall = await wallOf(page);
        if (wall !== null) bad.push(`bell ${href}: "${wall}"`);
        if (/#\/(people|home)\/?$/.test(await page.evaluate(() =>
          location.hash))) bad.push(`bell ${href}: a front page`);
      }
      await visit(page, "#/home/notices");
      await expect(page.locator("main li[data-key]:not(:has(a[href]))"))
        .toHaveCount(0);
      expect(bad).toEqual([]);
    });
 }
}
