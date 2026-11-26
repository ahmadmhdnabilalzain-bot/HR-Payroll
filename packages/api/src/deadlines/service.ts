import {
  OVERDUE_LABEL,
  type Deadline,
  type DeadlineStatus,
  type Filing,
  type Period,
  type TraceLine,
} from "@payroll/contract";
import {
  EMIRATISATION_PACKS,
  EngineError,
  gpssaDeadline,
  selectPack,
  wpsDeadline,
} from "@payroll/engine";
import type { Db } from "../db/db";
import type { HandlerDeps } from "../deps";
import { emiratisationReportFor } from "../emiratisation/report";
import { BinaryReply, type ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";
import { periodBounds } from "../leave/days";
import { toIcs } from "../export/ics";
import { dubaiDate } from "../time/dubai";
import { filingsOf } from "./filings";
import { daysBetween, deadlineStatus, DUE_SOON_DAYS } from "./status";

/** Product bound, not law: at most 400 days per calendar query. */
export const MAX_RANGE_DAYS = 400;

const LABEL: Record<DeadlineStatus, string> = { upcoming: "Upcoming",
  "due-soon": "Due soon", done: "Payment recorded",
  "done-late": "Payment recorded after the due date",
  overdue: OVERDUE_LABEL, info: "For information" };

const SOON_NOTE = `Due soon means within ${DUE_SOON_DAYS} days ` +
  "(product default, not law).";

const ym = (p: Period) => `${p.year}-${String(p.month).padStart(2, "0")}`;

interface Facts {
  today: string;
  runMonths: Set<string>;
  activeMonth: (p: Period, national: boolean) => boolean;
  filings: Map<string, Filing>;
}

function months(from: string, to: string): Period[] {
  const out: Period[] = [];
  let y = Number(from.slice(0, 4));
  let m = Number(from.slice(5, 7)) - 2;
  if (m < 1) { m += 12; y -= 1; }
  while (`${y}-${String(m).padStart(2, "0")}` <= to.slice(0, 7)) {
    out.push({ year: y, month: m });
    m += 1;
    if (m > 12) { m = 1; y += 1; }
  }
  return out;
}

function row(kind: Deadline["kind"], p: Period, due: string,
  alert: string | null, rule: TraceLine, f: Facts, filing: string)
  : Deadline {
  const done = f.filings.get(`${filing}:${ym(p)}`)?.doneOn ?? null;
  const status = deadlineStatus(f.today, due, alert, done);
  return { id: `${kind}:${ym(p)}`, kind, period: p, dueDate: due,
    alertFrom: alert, status, statusLabel: LABEL[status], doneOn: done,
    rule, productDefaults: [SOON_NOTE] };
}

/** One month's WPS and GPSSA rows; months before the pack give none. */
function monthRows(p: Period, f: Facts): Deadline[] {
  const out: Deadline[] = [];
  try {
    if (f.runMonths.has(ym(p)) || f.activeMonth(p, false)) {
      const w = wpsDeadline(p.year, p.month);
      out.push(row("wps-salary", p, w.value.dueDate, w.value.alertFrom,
        w.trace[0]!, f, "wps-salary"));
    }
    if (f.activeMonth(p, true)) {
      const g = gpssaDeadline(p.year, p.month);
      out.push(row("gpssa-contribution", p, g.value.lastDay, null,
        g.trace.at(-1)!, f, "gpssa"));
    }
  } catch (e) {
    if (!(e instanceof EngineError) || e.code !== "NO_PACK_FOR_DATE") {
      throw e;
    }
  }
  return out;
}

/** Plan 7's checkpoint dates for the band (status info). */
function checkpointRows(band: string, from: string, to: string)
  : Deadline[] {
  if (band !== "large" && band !== "mid") return [];
  const key = band === "large" ? "largeCheckpoints" : "midCheckpoints";
  const out: Deadline[] = [];
  for (let y = Number(from.slice(0, 4)); y <= Number(to.slice(0, 4)); y++) {
    const pack = selectPack(EMIRATISATION_PACKS, `${y}-01-01`);
    const p = pack.params[key]!;
    for (const md of String(p.value).split(",")) {
      const date = `${y}-${md.trim()}`;
      if (date < from || date > to) continue;
      out.push({ id: `emiratisation-checkpoint:${date}`,
        kind: "emiratisation-checkpoint", period: null, dueDate: date,
        alertFrom: null, status: "info", statusLabel: LABEL.info,
        doneOn: null, productDefaults: [], rule: { id:
          "deadline.emiratisation.checkpoint", label: "Emiratisation " +
          "checkpoint", formula: "checkpoint list of the band",
        inputs: { band }, result: date, rules: [{ key,
          value: String(p.value), status: p.status, packId: pack.id,
          packVersion: pack.version, overridden: false }] } });
    }
  }
  return out;
}

async function factsOf(tx: Db, deps: HandlerDeps, c: string,
  from: string, to: string): Promise<Facts> {
  const runs = await tx.query<{ year: number; month: number }>(
    `SELECT year, month FROM pay_runs WHERE company_id = $1
       AND status = 'approved'`, [c]);
  const emps = await tx.query<{ joining_date: string;
    last_working_date: string | null; worker_class: string }>(
    `SELECT joining_date, last_working_date, worker_class FROM employees
     WHERE company_id = $1`, [c]);
  const years = [...new Set([Number(from.slice(0, 4)) - 1,
    Number(from.slice(0, 4)), Number(to.slice(0, 4))])];
  const filings = await filingsOf(tx, deps, c, years);
  return { today: dubaiDate(deps.now()),
    runMonths: new Set(runs.map((r) => ym(r))),
    activeMonth: (p, national) => {
      const { first, last } = periodBounds(p);
      return emps.some((e) => (!national ||
        e.worker_class === "uae-national") && e.joining_date <= last &&
        (e.last_working_date === null || e.last_working_date >= first));
    },
    filings: new Map(filings.map((f) => [`${f.kind}:${ym(f.period)}`, f])) };
}

/** Every deadline due in [from, to], sorted by date then kind. */
export async function deadlinesBetween(tx: Db, deps: HandlerDeps,
  c: string, from: string, to: string): Promise<Deadline[]> {
  if (to < from) {
    throw new ApiError("VALIDATION_FAILED", undefined, { fields: ["to"] });
  }
  if (daysBetween(from, to) > MAX_RANGE_DAYS) {
    throw new ApiError("RANGE_TOO_LONG");
  }
  const f = await factsOf(tx, deps, c, from, to);
  const rows = months(from, to).flatMap((p) => monthRows(p, f))
    .filter((d) => d.dueDate >= from && d.dueDate <= to);
  const report = await emiratisationReportFor(tx, deps, c, f.today);
  return [...rows, ...checkpointRows(report.band, from, to)].sort((a, b) =>
    a.dueDate.localeCompare(b.dueDate) || a.kind.localeCompare(b.kind));
}

type Range = { from: string; to: string };

export async function listDeadlines(ctx: ReqCtx<unknown, Range>)
  : Promise<{ items: Deadline[] }> {
  return { items: await deadlinesBetween(ctx.tx, ctx.deps,
    ctx.tenant!.companyId, ctx.query.from, ctx.query.to) };
}

export async function downloadDeadlinesIcs(ctx: ReqCtx<unknown, Range>)
  : Promise<BinaryReply> {
  const items = await deadlinesBetween(ctx.tx, ctx.deps,
    ctx.tenant!.companyId, ctx.query.from, ctx.query.to);
  const text = toIcs(items, ctx.deps.now());
  return new BinaryReply(new TextEncoder().encode(text),
    "text/calendar; charset=utf-8", "deadlines.ics");
}
