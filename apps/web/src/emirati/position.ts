import {
  bandOf,
  bandShift,
  countFacts,
  emiratiRule,
  evalLarge,
  evalMid,
  fils,
  formatAed,
  type Band,
  type Counts,
  type CountView,
  type LargeEval,
  type MidEval,
} from "@payroll/engine";
import type {
  CompanyRecord,
} from "./state";
import { factsOf, type PersonRec } from "./model";
import type { Profile, Regime } from "../intel/workforce/types";
import { sectorWord, type Lang } from "./data";
import type { Say } from "./words";

/**
 * The rule view as data: one row per figure, each with the keys of the
 * rules it rests on, so the screen can print the source, the status and
 * the lawyer flag beside it, and a test can check that none is missing.
 * A "count" row is a plain count of people and names no rule. Pure.
 */

export interface Cell { value: string; keys: readonly string[] | null }
export interface Row { id: string; label: string; cell: Cell }
export interface Compare { id: string; label: string; plain: Cell;
  strict: Cell }
export interface Warn { id: string; text: string; keys: readonly string[] }

export interface Model {
  day: string;
  regime: "private" | "sector";
  band: Band;
  headcount: number;
  /** The sentence at the top when no number can be shown. */
  headline: Cell | null;
  rows: Row[];
  compare: Compare[];
  /** Rows of the 20 to 49 table, one cell per year or amount. */
  mid: Row[];
  warnings: Warn[];
  /** Things HR must still enter, in words. */
  inputs: string[];
  counts: Counts;
  large: LargeEval | null;
  midEval: MidEval | null;
}

export interface Input {
  say: Say;
  lang: Lang;
  day: string;
  profile: Profile;
  regime: Regime;
  recs: readonly PersonRec[];
  company: CompanyRecord;
  /** People with a recorded ending or resignation. */
  leaverIds: readonly string[];
}

/** Rows that name no rule: counts of people only. */
export const COUNT_ROWS = ["headcount", "skilledPosts", "skilledUnset"];

const pct = (bps: number): string =>
  `${(bps / 100).toFixed(bps % 100 === 0 ? 0 : 1)}%`;
const aed = (f: bigint): string => formatAed(fils(f));
const NA: Cell = { value: "-", keys: [] };

const COUNT_KEYS = ["emirati.countedNationalities", "emirati.minWageFils",
  "emirati.minWageBasis", "emirati.count.filters"];
const STRICT_KEYS = ["emirati.count.filters", "emirati.minWageBasis",
  "emirati.countedNationalities"];
const TARGET_KEYS = ["emirati.band50.targetBps",
  "emirati.band50.requiredRounding", "emirati.band50.denominator"];

const cell = (value: string, keys: readonly string[] | null): Cell =>
  ({ value, keys });

function dayWord(iso: string): string {
  const m = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug",
    "Sep", "Oct", "Nov", "Dec"][Number(iso.slice(5, 7)) - 1] ?? "";
  return `${String(Number(iso.slice(8, 10)))} ${m} ${iso.slice(0, 4)}`;
}

function targetCell(m: LargeEval, say: Say): Cell {
  const t = m.target;
  if (t.kind === "target") return cell(say("t.target", {
    pct: pct(t.bps), by: dayWord(t.by) }), t.ruleKeys);
  return cell(say(t.kind === "none-after-end" ? "t.none" : "t.nofig"),
    t.ruleKeys);
}

function viewCell(v: CountView, f: (x: CountView) => string | null,
  keys: readonly string[]): Cell {
  const out = f(v);
  return out === null ? NA : cell(out, keys);
}

function compareRows(m: LargeEval, say: Say): Compare[] {
  const row = (id: string, label: string,
    f: (x: CountView) => string | null, keys: readonly string[]):
    Compare => ({ id, label, plain: viewCell(m.plain, f, keys),
    strict: viewCell(m.strict, f, keys) });
  const exp = (x: CountView): string | null => x.exposure === null ||
    x.exposure.monthlyFils === null ? null : aed(x.exposure.monthlyFils);
  return [
    { id: "have", label: say("row.have"),
      plain: cell(String(m.plain.have), COUNT_KEYS),
      strict: cell(String(m.strict.have), STRICT_KEYS) },
    row("required", say("row.required"), (x) => x.required === null
      ? null : String(x.required), TARGET_KEYS),
    row("gap", say("row.gap"), (x) => x.gap === null ? null
      : String(x.gap), TARGET_KEYS),
    row("hire", say("row.hire"), (x) => x.hires === null ? null
      : String(x.hires), TARGET_KEYS),
    row("exposure", say("row.exposure"), exp,
      ["emirati.contribution.monthlyPerPostFils",
        "emirati.contribution.formula",
        "emirati.contribution.indicativeRule"]),
  ];
}

function midRows(e: MidEval, say: Say): Row[] {
  const out: Row[] = [];
  if (e.state === "before-regime") {
    return [{ id: "mid-before", label: say("mid.before"),
      cell: cell("-", e.ruleKeys) }];
  }
  if (e.state === "none-after-end") {
    out.push({ id: "mid-none", label: say("mid.none"),
      cell: cell("-", e.ruleKeys) });
  } else if (e.state === "maintain") {
    out.push({ id: "mid-maintain", label: say("mid.maintain"),
      cell: cell("-", e.ruleKeys) });
  } else {
    out.push({ id: "mid-required", label: say("mid.required",
      { year: e.year }), cell: cell(String(e.required), e.ruleKeys) },
    { id: "mid-short", label: say("mid.short"),
      cell: cell(String(e.short), e.ruleKeys) },
    { id: "mid-alt", label: say("mid.alt", { n: e.shortIfTotal ?? 0 }),
      cell: cell(String(e.shortIfTotal), e.ruleKeys) });
  }
  out.push({ id: "mid-made", label: say("mid.made"),
    cell: cell(String(e.made), e.ruleKeys) });
  for (const x of e.exposures) {
    out.push({ id: `mid-exp-${x.ruleKey}`, label: say("mid.contrib",
      { from: dayWord(x.from) }), cell: cell(aed(x.fils), [x.ruleKey]) });
  }
  return out;
}

/** The count and the 50-plus evaluation for a list of people. */
function evaluate(recs: readonly PersonRec[], day: string) {
  const facts = factsOf(recs, day);
  const counts = countFacts(facts, day);
  return { facts, counts, headcount: facts.length,
    large: evalLarge(counts, day) };
}

function leaverWarnings(i: Input, now: ReturnType<typeof evaluate>,
  say: Say): Warn[] {
  const out: Warn[] = [];
  const ids = new Set(i.leaverIds);
  const left = i.recs.filter((r) => !ids.has(r.id));
  const after = evaluate(left, i.day);
  const n = now.headcount - after.headcount;
  if (n <= 0) return out;
  const a = now.large.plain.gap;
  const b = after.large.plain.gap;
  if (a !== null && b !== null && b > a) out.push({ id: "w-leaver",
    text: say("w.leaver", { n, a, b }), keys: TARGET_KEYS });
  const shift = bandShift(now.headcount, n);
  if (shift !== null && shift.from === "large") {
    const f = (k: string): string => aed(BigInt(Number(
      emiratiRule(k).value)));
    out.push({ id: "w-band", text: say("w.band", { a: now.headcount,
      b: after.headcount }), keys: ["emirati.circumvention.baseline"] },
    { id: "w-ladder", text: say("w.ladder",
      { a: f("emirati.circumvention.fine_1"),
        b: f("emirati.circumvention.fine_2"),
        c: f("emirati.circumvention.fine_3") }),
    keys: ["emirati.circumvention.fine_1", "emirati.circumvention.fine_2",
      "emirati.circumvention.fine_3"] });
  }
  return out;
}

function sectorModel(i: Input, base: Model): Model {
  const say = i.say;
  const noun = sectorWord(i.profile, i.lang);
  const key = i.profile === "insurer" ? "emirati.cbuae.sectorTarget.insurance"
    : "emirati.cbuae.sectorTarget.banking";
  const ref = emiratiRule(key);
  const rows: Row[] = [{ id: "sector-ref", label: say("tbc.ref",
    { pct: pct(Number(ref.value)) }), cell: cell(pct(Number(ref.value)),
    [key]) }, { id: "sector-staff", label: say("tbc.staff"),
    cell: cell("-", ["emirati.cbuae.bindingInstrument"]) }];
  const warnings: Warn[] = [{ id: "w-sector", text: say("tbc.why",
    { sector: noun }), keys: ["emirati.cbuae.regime",
    "emirati.cbuae.bindingInstrument"] }];
  if (i.company.regimeConfirmed) {
    warnings.push({ id: "w-confirmed", text: say("tbc.confirmed",
      { note: i.company.regimeNote }), keys: ["emirati.cbuae.regime"] });
  }
  return { ...base, regime: "sector", band: bandOf(base.headcount),
    headline: cell(say("tbc.target", { sector: noun }),
      ["emirati.cbuae.regime"]), rows: [...base.rows, ...rows],
    warnings };
}

/** The whole rule view for one company on one day. */
export function buildModel(i: Input): Model {
  const say = i.say;
  const now = evaluate(i.recs, i.day);
  const band = bandOf(now.headcount);
  const rows: Row[] = [
    { id: "headcount", label: say("row.headcount"),
      cell: cell(String(now.headcount), null) },
    { id: "skilledPosts", label: say("row.skilledPosts"),
      cell: cell(String(now.counts.skilledPosts), null) }];
  if (now.counts.skilledUnset > 0) rows.push({ id: "skilledUnset",
    label: say("row.skilledUnset"),
    cell: cell(String(now.counts.skilledUnset), null) });
  const base: Model = { day: i.day, regime: "private", band,
    headcount: now.headcount, headline: null, rows, compare: [], mid: [],
    warnings: [], inputs: [], counts: now.counts, large: null,
    midEval: null };
  if (i.regime === "CBUAE_SECTOR") return sectorModel(i, base);
  return privateModel(i, base, now);
}

function privateModel(i: Input, base: Model,
  now: ReturnType<typeof evaluate>): Model {
  const say = i.say;
  const m: Model = { ...base, rows: [...base.rows], inputs: [] };
  const c = now.counts;
  m.rows.push({ id: "gcc", label: say("row.gcc"),
    cell: cell(String(c.gcc), ["emirati.countedNationalities"]) });
  if (c.plainBorderline > 0) m.rows.push({ id: "border",
    label: say("row.border"), cell: cell(String(c.plainBorderline),
      ["emirati.minWageBasis"]) });
  if (c.wageFailed > 0) m.rows.push({ id: "wageFail",
    label: say("row.wageFail"), cell: cell(String(c.wageFailed),
      ["emirati.minWageFils"]) });
  if (c.skilledUnset > 0) m.inputs.push(say("in.skilled",
    { n: c.skilledUnset }));
  if (c.strictNotRecorded > 0) m.inputs.push(say("in.records",
    { n: c.strictNotRecorded }));
  if (m.band === "under20") {
    m.headline = cell(say("band.under20"), ["emirati.band20.minHeadcount"]);
    return m;
  }
  if (m.band === "mid") return midModel(i, m);
  m.large = now.large;
  m.rows.push({ id: "target", label: say("row.target"),
    cell: targetCell(now.large, say) });
  m.compare = compareRows(now.large, say);
  m.warnings.push(...leaverWarnings(i, now, say));
  return m;
}

function midModel(i: Input, m: Model): Model {
  const say = i.say;
  const co = i.company;
  m.headline = cell(say("mid.needNotice"),
    ["emirati.band20.notificationRequired", "emirati.band20.activityCount"]);
  if (co.notified === "no") {
    m.headline = cell(say("mid.notNotified"),
      ["emirati.band20.notificationRequired"]);
    return m;
  }
  if (co.notified !== "yes") return m;
  m.headline = null;
  m.midEval = evalMid(factsOf(i.recs, i.day), i.day);
  m.mid = midRows(m.midEval, say);
  return m;
}

/** Every rule key a model prints, once, in order of first use. */
export function keysOf(m: Model): string[] {
  const seen: string[] = [];
  const add = (ks: readonly string[] | null): void => {
    for (const k of ks ?? []) if (!seen.includes(k)) seen.push(k);
  };
  add(m.headline?.keys ?? null);
  for (const r of [...m.rows, ...m.mid]) add(r.cell.keys);
  for (const c of m.compare) {
    add(c.plain.keys);
    add(c.strict.keys);
  }
  for (const w of m.warnings) add(w.keys);
  return seen;
}
