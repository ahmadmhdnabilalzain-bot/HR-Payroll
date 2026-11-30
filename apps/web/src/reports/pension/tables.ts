import { fils, type Fils } from "@payroll/engine";
import { formatDate, formatMonth } from "../../i18n/format";
import type { Lang } from "../../i18n/types";
import type { PensionRow, PensionView } from "../../pension/model";
import type { Cell } from "../../lib/csv";
import { gccName } from "../../emirati/data";
import type { PdfSection } from "../../pdf/types";
import { sayIn, type Say } from "./words";

/**
 * The two report tables as pure data (no React, no clock): the screen,
 * the CSV and the PDF are all built from these same rows. With the
 * setting off the builder returns `off` and carries no figure at all.
 */
export interface Col { label: string; end?: boolean; money?: boolean }

export interface Table {
  /** The setting is off: show the empty state, never a figure. */
  off: boolean;
  period: string;
  columns: Col[];
  rows: Cell[][];
  total: Cell[];
  /** The one figure over computed rows. */
  figure: Fils;
  /** Rows listed but not computed (each carries its reason). */
  skipped: number;
  /** Computed rows. */
  computed: number;
  note: string;
}

const pad = (n: number): string => String(n).padStart(2, "0");

/** The 1st to 15th of the month after the run's month, as ISO dates. */
export function dueWindow(year: number, month: number):
  { from: string; to: string } {
  const y = month === 12 ? year + 1 : year;
  const m = month === 12 ? 1 : month + 1;
  return { from: `${y}-${pad(m)}-01`, to: `${y}-${pad(m)}-15` };
}

const period = (v: PensionView, lang: Lang): string =>
  formatMonth(`${v.year}-${pad(v.month)}`, lang);

const money = (f: Fils): Cell => ({ fils: f });
const name = (r: PensionRow, lang: Lang): string =>
  lang === "ar" ? r.name.ar : r.name.en;

function empty(v: PensionView, lang: Lang, columns: Col[], note: string):
  Table {
  return { off: true, period: period(v, lang), columns, rows: [],
    total: [], figure: fils(0n), skipped: 0, computed: 0, note };
}

export function pensionColumns(say: Say): Col[] {
  return [{ label: say("p.person") }, { label: say("p.site") },
    { label: say("p.cohort") },
    { label: say("p.salary"), end: true, money: true },
    { label: say("p.employee"), end: true, money: true },
    { label: say("p.employer"), end: true, money: true },
    { label: say("p.gov"), end: true, money: true },
    { label: say("p.payable"), end: true, money: true },
    { label: say("p.status") }];
}

/** Pension contributions: UAE nationals, computed or with the reason. */
export function pensionTable(v: PensionView, lang: Lang): Table {
  const say = sayIn(lang);
  const columns = pensionColumns(say);
  if (!v.settings.computePension) return empty(v, lang, columns,
    say("p.off"));
  const nationals = v.rows.filter((r) => r.national);
  const dash: Cell[] = ["-", "-", "-", "-", "-"];
  let salary = 0n, gross = 0n;
  const rows = nationals.map((r): Cell[] => {
    const head: Cell[] = [name(r, lang),
      `${r.site} / ${r.emirate ?? say("p.noEmirate")}`,
      r.cohort === null ? say("p.noCohort")
        : say(r.cohort === "law7-1999" ? "p.l7" : "p.dl57")];
    const p = r.pension;
    if (p.status === "computed") {
      salary += p.salary;
      gross += p.employerGross;
      return [...head, money(p.salary), money(p.employee),
        money(p.employerGross), money(p.govSupport),
        money(p.employerPayable), say("p.computed")];
    }
    return [...head, ...dash,
      p.status === "not-computed" ? p.reason[lang] : say("p.noCohort")];
  });
  const t = v.totals;
  const skipped = nationals.length - t.pensionComputed;
  const window = dueWindow(v.year, v.month);
  const note = [say("p.due", { from: formatDate(window.from, lang),
    to: formatDate(window.to, lang) }),
  ...(skipped > 0 ? [say("p.skipped", { n: skipped })] : []),
  say("p.source")].join(" ");
  return { off: false, period: period(v, lang), columns, rows,
    total: [say("p.total", { n: t.pensionComputed }), "", "",
      money(fils(salary)), money(t.employee), money(fils(gross)),
      money(t.govSupport), money(t.employerPayable), ""],
    figure: t.employerPayable, skipped, computed: t.pensionComputed,
    note };
}

export function dewsColumns(say: Say): Col[] {
  return [{ label: say("d.person") }, { label: say("d.joined") },
    { label: say("d.tier") },
    { label: say("d.base"), end: true, money: true },
    { label: say("d.amount"), end: true, money: true },
    { label: say("d.dueBy") }, { label: say("d.status") }];
}

const tierOf = (bps: bigint | null, say: Say): string =>
  bps === null ? say("d.split")
    : bps === 583n ? say("d.first") : say("d.later");

/** DEWS statement: DIFC employer contributions, by person. */
export function dewsTable(v: PensionView, lang: Lang,
  joined: (employeeId: string) => string): Table {
  const say = sayIn(lang);
  const columns = dewsColumns(say);
  if (!v.settings.difcEmployer) return empty(v, lang, columns,
    say("d.off"));
  const rows = v.rows.map((r): Cell[] => {
    const head: Cell[] = [name(r, lang), joined(r.employeeId)];
    const d = r.dews;
    if (d.status === "computed") {
      const x = d.result;
      const none = x.status === "none-due";
      return [...head, tierOf(x.rateBps, say), money(x.base),
        money(x.amount), formatDate(x.dueBy, lang),
        none ? say("d.nothing") : say("d.computed")];
    }
    return [...head, "-", "-", "-", "-", d.status === "not-computed"
      ? (r.national && lang === "ar" ? say("d.national") : d.reason)
      : say("d.none")];
  });
  const skipped = v.rows.length - v.totals.dewsComputed;
  const note = [say("d.dueLine"),
    ...(skipped > 0 ? [say("d.skipped", { n: skipped })] : []),
    say("d.source")].join(" ");
  let base = 0n;
  for (const r of v.rows) {
    if (r.dews.status === "computed") base += r.dews.result.base;
  }
  return { off: false, period: period(v, lang), columns, rows,
    total: [say("d.total", { n: v.totals.dewsComputed }), "", "",
      money(fils(base)), money(v.totals.dews), "", ""],
    figure: v.totals.dews, skipped, computed: v.totals.dewsComputed,
    note };
}

export function gccColumns(say: Say): Col[] {
  return [{ label: say("g.person") }, { label: say("g.home") },
    { label: say("g.status") },
    { label: say("g.employee"), end: true, money: true },
    { label: say("g.employer"), end: true, money: true }];
}

/**
 * GCC nationals' home-scheme lines: a section of its own, never merged
 * into the UAE national table or its totals. `off` also when the
 * setting is on but no GCC national is on the run (nothing to list).
 */
export function gccTable(v: PensionView, lang: Lang): Table {
  const say = sayIn(lang);
  const columns = gccColumns(say);
  const people = v.rows.filter((r) => r.gccNational);
  if (!v.settings.computePension || people.length === 0) {
    return empty(v, lang, columns, "");
  }
  const dash: Cell[] = ["-", "-"];
  const rows = people.map((r): Cell[] => {
    const head: Cell[] = [name(r, lang), r.homeCountry === null
      ? say("g.homeNone") : gccName(r.homeCountry, lang)];
    const g = r.gcc;
    if (g.status === "computed") {
      return [...head, say("g.computed"), money(g.result.employee),
        money(g.result.employer)];
    }
    return [...head, g.status === "not-computed" ? g.reason[lang]
      : say("g.notComputed"), ...dash];
  });
  const t = v.totals;
  const skipped = people.length - t.gccComputed;
  const note = [say("g.note"),
    ...(skipped > 0 ? [say("g.skipped", { n: skipped })] : [])].join(" ");
  return { off: false, period: period(v, lang), columns, rows,
    total: [say("g.total", { n: t.gccComputed }), "", "",
      money(t.gccEmployee), money(t.gccEmployer)],
    figure: t.gccEmployer, skipped, computed: t.gccComputed, note };
}

/** The GCC section as extra PDF sections (none when there are no rows). */
export function gccPdfSections(t: Table, lang: Lang): PdfSection[] {
  if (t.off) return [];
  return [{ heading: sayIn(lang)("g.title"),
    table: { columns: t.columns.map((c) => c.label), rows: t.rows,
      align: t.columns.map((c) => (c.end === true ? "end" : "start")),
      total: t.total, money: [3, 4] } },
  { paragraphs: [t.note] }];
}
