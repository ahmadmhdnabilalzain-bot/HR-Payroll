import {
  gratuityAccrualForRun,
  gratuityLiability,
  type AccrualPerson,
  type GratuityAccrual,
  type GratuityLiability,
  type WorkerClass,
} from "@payroll/engine";

/** What the engine needs of the company (the demo company has it). */
export interface GaCompany {
  employees: readonly { id: string; departmentId: string;
    joiningDate: string; leavingDate: string | null;
    basicMonthly: AccrualPerson["basicMonthly"];
    workerClass: WorkerClass }[];
}

/**
 * Gratuity accrual and the liability report (LEDGER 24da rows 24, 25).
 * One slice: the client's setting (posting to the ledger is OFF until
 * the General manager turns it on, so the untouched story's ledger and
 * headline figures do not move) and the accrual method, with a log of
 * each change. The figures themselves are the engine's
 * (`gratuityAccrualForRun`, `gratuityLiability`), worked out from the
 * demo company each time: nothing computed is stored.
 */
export type GaMethod = "statutory-entitlement" | "accrue-from-joining";
export const GA_METHODS: readonly GaMethod[] = ["statutory-entitlement",
  "accrue-from-joining"];

export interface GaSetting {
  posting: boolean;
  method: GaMethod;
}

export interface GaLog extends GaSetting {
  seq: number;
  by: string;
  on: string;
}

export interface GratAccSlice {
  gratAcc: GaSetting & { log: GaLog[] };
}

export const GA_START: GaSetting = { posting: false,
  method: "statutory-entitlement" };

export const GRATACC_INITIAL: GratAccSlice = { gratAcc: { ...GA_START,
  log: [] } };

export type GratAccAction = { type: "ga-setting"; setting: GaSetting;
  by: string; on: string };

type Host = GratAccSlice & { role: string; readOnly: boolean };

/** Only the General manager changes it; a same value is no change. */
export function reduceGratAcc<S extends Host>(s: S, a: GratAccAction): S {
  const g = s.gratAcc;
  const next = a.setting;
  if (s.readOnly || s.role !== "gm") return s;
  if (!GA_METHODS.includes(next.method)) return s;
  if (next.posting === g.posting && next.method === g.method) return s;
  return { ...s, gratAcc: { ...next, log: [...g.log, { ...next,
    by: a.by, on: a.on, seq: g.log.length + 1 }] } };
}

/** The people as the engine reads them: an opaque id, never a name. */
export function accrualPeople(c: GaCompany,
  deptName: (id: string) => string): AccrualPerson[] {
  return c.employees.map((e) => ({ ref: e.id,
    department: deptName(e.departmentId), joiningDate: e.joiningDate,
    lastWorkingDate: e.leavingDate, basicMonthly: e.basicMonthly,
    workerClass: e.workerClass, unpaidLeaveDays: 0, leaveHalves: 0 }));
}

/** The run's id and month: the demo's one run, "2026-10". */
export const runKey = (run: string): string => run;

/** The accrual of the signed-off run, or null while it is not signed. */
export function accrualOf(people: readonly AccrualPerson[], run: string,
  method: GaMethod, signed: boolean): GratuityAccrual | null {
  if (!signed) return null;
  return gratuityAccrualForRun({ runId: runKey(run), period: run, people,
    method, posted: [] });
}

/** One journal the ledger reads (ledger/derive `OtherPosting` shape). */
export interface GaPosting {
  id: string;
  date: string;
  by: string;
  detail: string;
  lines: { account: string; debit: bigint; credit: bigint;
    department: string | null }[];
}

/** The ledger's posting: none while the setting is off. */
export function gaPostings(a: GratuityAccrual | null, on: boolean,
  date: string, by: string): GaPosting[] {
  if (!on || a === null || a.journal === null) return [];
  return [{ id: `auto:${a.key}`, date, by, detail: a.period,
    lines: a.journal.lines.map((l) => ({ account: l.accountCode,
      debit: l.debit, credit: l.credit, department: l.departmentId })) }];
}

export function liabilityOf(people: readonly AccrualPerson[],
  from: string, to: string, method: GaMethod): GratuityLiability {
  return gratuityLiability(people, from, to, method);
}

const DAY = /^\d{4}-\d{2}-\d{2}$/;

export type RangeWhy = "bad-date" | "reversed" | null;

/** Why a chosen range cannot be shown, or null. */
export function whyNotRange(from: string, to: string): RangeWhy {
  if (!DAY.test(from) || !DAY.test(to)) return "bad-date";
  return to < from ? "reversed" : null;
}
