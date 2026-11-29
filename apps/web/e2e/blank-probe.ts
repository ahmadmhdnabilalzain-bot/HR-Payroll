import type { Page } from "@playwright/test";

/**
 * What one screen shows, measured for the blank-page report and the
 * ratchet (LEDGER 24v). A screen is "bare" when it lists nothing, shows
 * only an empty-state line, or draws no figure; the walk also presses
 * every filter chip and tab on a screen, since a band with 0 behind it
 * is a blank page one click away.
 */
export interface Sample {
  /** Rows a list or table shows (data-row, table rows, list items). */
  rows: number;
  /** Characters of text in the page body. */
  chars: number;
  /** Characters of the page's own words (no head, no area tabs). */
  body: number;
  /** Buttons, inputs and switches the page offers (not in head/nav). */
  controls: number;
  /** Empty-state lines the page shows (class or wording). */
  empties: string[];
  /** Figures that read as zero ("0", "AED 0.00", "0 of 0"). */
  zeros: number;
  /** Charts drawn (svg with a role) and how many marks they hold. */
  charts: number;
  marks: number;
  /** Chips and tabs pressed on this page, and the label pressed. */
  chip: string | null;
  /** The chip's own count, when it shows one. */
  chipCount: number | null;
  /** A sign the page is still loading. */
  loading: boolean;
  /** A wall: this seat may not open the page (by design, not blank). */
  wall: boolean;
}

const WALL = new RegExp("outside your view|this page is for|not on for " +
  "your|does not exist|not found|not yours to open", "i");

export interface Visit {
  hash: string;
  base: Sample;
  chips: Sample[];
}

const EMPTY_TEXT = "^(nothing|no [a-z]|none\\b|all clear|there (is|are) no|" +
  "you have no|no one|nobody)";

/** Runs in the page. Kept as one function so it can be serialised. */
function probe(args: { chip: string | null; chipCount: number | null;
  hash: string; wall: string; emptyText: string }): Sample {
  const wallRe = new RegExp(args.wall, "i");
  const main = document.querySelector("main") ?? document.body;
  const text = (main as HTMLElement).innerText ?? "";
  const skip = (el: Element): boolean =>
    el.closest("nav, header, [aria-hidden=true], [hidden]") !== null;
  const rowSets = [
    main.querySelectorAll("[data-row]"),
    main.querySelectorAll("tbody tr"),
    main.querySelectorAll("[role=row]:not(thead *)"),
    main.querySelectorAll("ul:not([role=group]) > li[data-key]"),
    main.querySelectorAll("ul > li"),
  ];
  let rows = 0;
  for (const set of rowSets) {
    const n = [...set].filter((e) => !skip(e)
      && (e as HTMLElement).innerText.trim() !== ""
      && e.getAttribute("aria-hidden") !== "true").length;
    rows = Math.max(rows, n);
  }
  const re = new RegExp(args.emptyText, "i");
  const empties = new Set<string>();
  for (const el of main.querySelectorAll("*")) {
    if (el.closest("[aria-hidden=true], [hidden]") !== null) continue;
    const cls = (el.getAttribute("class") ?? "");
    const own = [...el.childNodes].filter((n) => n.nodeType === 3)
      .map((n) => n.textContent ?? "").join(" ").replace(/\s+/g, " ")
      .trim();
    const flagged = /(^|_)(empty|emptyState|clear|allClear)(_|$)/i
      .test(cls);
    if ((flagged || (own.length > 0 && own.length < 160
      && re.test(own))) && (el as HTMLElement).innerText?.trim()) {
      empties.add((el as HTMLElement).innerText.replace(/\s+/g, " ")
        .trim().slice(0, 100));
    }
  }
  let zeros = 0;
  for (const el of main.querySelectorAll("strong, b, output, "
    + "[class*=value], [class*=figure], [class*=tile] *, td, dd")) {
    if (el.children.length > 0 || skip(el)) continue;
    const t = (el.textContent ?? "").trim();
    if (/^(AED\s*)?0([.,]0+)?(\s*(AED|%|days?|h|hrs?))?$/i.test(t)) {
      zeros += 1;
    }
  }
  const charts = [...main.querySelectorAll("svg[role=img], svg:has(title)")]
    .filter((s) => !skip(s) && s.getBoundingClientRect().width > 80);
  let marks = 0;
  for (const c of charts) {
    marks += c.querySelectorAll("rect, circle, path[d]").length;
  }
  const loading = main.querySelector("[aria-busy=true]") !== null
    || /^(loading|opening)\b/i.test(text.trim())
    || (args.hash !== "" && location.hash !== args.hash);
  // The words of the page itself: without the area tabs and the head.
  const clone = main.cloneNode(true) as HTMLElement;
  clone.querySelectorAll("nav, header, [aria-hidden=true], [hidden], "
    + "style, script").forEach((e) => e.remove());
  const body = (clone.textContent ?? "").replace(/\s+/g, " ").trim().length;
  const controls = [...main.querySelectorAll(
    "input, select, textarea, button, [role=switch], [role=checkbox]")]
    .filter((e) => !skip(e)).length;
  return { rows, chars: text.replace(/\s+/g, " ").trim().length, body,
    controls, empties: [...empties].slice(0, 4), zeros,
    charts: charts.length, marks, chip: args.chip,
    chipCount: args.chipCount, loading,
    wall: wallRe.test(text.slice(0, 400)) };
}

/** Read the page until it has been the same for three reads in a row, is
 * on the asked route and no request is in flight. */
export async function sample(page: Page, hash: string,
  chip: string | null = null, chipCount: number | null = null):
  Promise<Sample> {
  let last = "";
  let same = 0;
  let out: Sample | null = null;
  const busy = track(page);
  for (let i = 0; i < 60; i++) {
    await page.waitForTimeout(100);
    out = await page.evaluate(probe, { chip, chipCount, hash,
      emptyText: EMPTY_TEXT, wall: WALL.source });
    const key = JSON.stringify(out);
    same = key === last && !out.loading && busy.n <= 0 ? same + 1 : 0;
    if (same >= 3) return out;
    last = key;
  }
  return out as Sample;
}

/** Requests in flight per page (a route's code may still be loading). */
const BUSY = new WeakMap<Page, { n: number }>();
function track(page: Page): { n: number } {
  let b = BUSY.get(page);
  if (b === undefined) {
    const c = { n: 0 };
    b = c;
    BUSY.set(page, c);
    page.on("request", () => { c.n += 1; });
    page.on("requestfinished", () => { c.n -= 1; });
    page.on("requestfailed", () => { c.n -= 1; });
  }
  return b;
}

interface Chip { label: string; count: number | null; index: number }

/** Only filter bands and tab lists are pressed: a plain toggle may
 * change the demo's state mid-walk. The area tabs are routes of their
 * own, in the route list. */
const CHIP_SEL = "main [role=group][aria-label^=Filter] button, "
  + "main [data-glide=seg] button, main [role=tablist] [role=tab]";

async function chipsOf(page: Page): Promise<Chip[]> {
  return page.evaluate((sel) => {
    const out: { label: string; count: number | null; index: number }[] = [];
    [...document.querySelectorAll(sel)].forEach((b, index) => {
      if (b.closest("[aria-hidden=true], [hidden]") !== null) return;
      if (b.getAttribute("aria-pressed") === "true"
        || b.getAttribute("aria-selected") === "true") return;
      const num = b.querySelector(".tabular, [class*=count]");
      const c = num === null ? NaN : Number((num.textContent ?? "")
        .replace(/[^0-9]/g, "") || NaN);
      const label = (b.textContent ?? "").replace(/\s+/g, " ").trim()
        .replace(/\s*\d+$/, "");
      out.push({ label, count: Number.isNaN(c) ? null : c, index });
    });
    return out.slice(0, 12);
  }, CHIP_SEL);
}

/** Visit one route: the page as it opens, then each chip pressed in turn
 * (the page is put back by opening the route again). */
export async function visit(page: Page, hash: string,
  withChips: boolean): Promise<Visit> {
  await page.evaluate((h) => { location.hash = h; }, hash);
  const base = await sample(page, hash);
  const chips: Sample[] = [];
  if (!withChips) return { hash, base, chips };
  const list = await chipsOf(page);
  for (const c of list) {
    const btn = page.locator(CHIP_SEL).nth(c.index);
    const ok = await btn.click({ timeout: 800 }).then(() => true,
      () => false);
    if (!ok) continue;
    if (!page.url().endsWith(hash)) {
      await page.evaluate((h) => { location.hash = h; }, hash);
      continue;
    }
    chips.push(await sample(page, hash, c.label, c.count));
  }
  if (list.length > 0) {
    await page.evaluate((h) => { location.hash = "#/"; location.hash = h; },
      hash);
  }
  return { hash, base, chips };
}

/**
 * The one rule for a blank page (the report and the ratchet both use
 * it). A page is bare when it lists nothing, draws no chart and holds
 * little beyond its head: it shows only an empty-state line, or next to
 * nothing. A full page with one empty section ("No deductions this
 * month") is not bare; the report lists those as sections.
 */
export function isBare(s: Sample): boolean {
  if (s.loading || s.wall || s.rows > 0 || s.charts > 0) return false;
  if (s.chip !== null) return s.empties.length > 0 || s.chipCount === 0;
  return s.body < 80 || (s.empties.length > 0 && s.body < 300);
}

/** The visits with their bare keys written in (for the report script,
 * which must not repeat the rule). */
export function withBare(all: Visit[]): (Visit & { bare: string[] })[] {
  return all.map((v) => ({ ...v, bare: bareOf(v) }));
}

/** The bare screens of one visit, as `route` or `route [chip]` keys. */
export function bareOf(v: Visit): string[] {
  const out: string[] = [];
  if (isBare(v.base)) out.push(v.hash);
  for (const c of v.chips) {
    if (isBare(c) && c.chip !== null) out.push(`${v.hash} [${c.chip}]`);
  }
  return out;
}
