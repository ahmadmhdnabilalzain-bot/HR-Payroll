import { fils } from "@payroll/engine";
import {
  fromWireMoney,
  toWireMoney,
  type WirePayCorrection,
  type WirePayCorrectionCreate,
  type WirePayCorrectionEffect,
  type WirePayCorrectionLine,
} from "../contract";
import type { WireRequest } from "../transport";
import { param, signedIn, type Ctx } from "./context";
import { MockFail, notFound } from "./fail";
import { findRun } from "./handlers-payroll";
import { newId, record, replace } from "./state";

/**
 * The pay-correction routes offline (spec 7a), the same rules as the
 * server's `pay-corrections.ts`: an approved run only; each line names a
 * person with a payslip in the run; the chain is HR then the owner (the
 * server's two-step fallback), a different person at each step, a recent
 * MFA code on the last. A run whose file exists refuses a line that
 * changes the file. The run and its payslips are never touched.
 */
const CHAIN = [{ who: "hr", mfaStepUp: false },
  { who: "owner", mfaStepUp: true }] as const;

type Wire = WirePayCorrection;
type Line = WirePayCorrectionLine;

const find = (c: Ctx, id: string): Wire => {
  const x = c.s.payCorrections.find((p) => p.id === id);
  if (x === undefined) throw notFound("pay correction");
  return x;
};

const bigOf = (m: string): bigint => fromWireMoney(m);
const wire = (n: bigint) => toWireMoney(fils(n));

function totals(lines: readonly Line[]) {
  let to = 0n;
  let back = 0n;
  for (const l of lines) {
    if (l.direction === "owed-to-person") to += bigOf(l.amount);
    else back += bigOf(l.amount);
  }
  return { totalOwedToPeople: wire(to), totalOwedBack: wire(back) };
}

function audit(c: Ctx, action: string, x: Wire,
  extra: Record<string, string | number> = {}): void {
  const run = findRun(c, x.payRunId);
  record(c.s, signedIn(c), { at: c.now, action,
    entityType: "pay-correction", entityId: x.id,
    data: { year: run.period.year, month: run.period.month, ...extra } });
}

function approvedRun(c: Ctx, id: string) {
  const run = findRun(c, id);
  if (run.status !== "approved") {
    throw new MockFail("RUN_NOT_APPROVED", "the run is not signed off");
  }
  return run;
}

const fileIsOut = (c: Ctx, runId: string): boolean =>
  findRun(c, runId).sifFileId !== null;

function create(c: Ctx, r: WireRequest): Wire {
  const body = r.body as WirePayCorrectionCreate;
  const run = approvedRun(c, param(r));
  const inRun = new Set(c.s.payslips.filter((p) => p.payRunId === run.id)
    .map((p) => p.employeeId));
  const outside = new Set(body.lines.filter((l) =>
    !inRun.has(l.employeeId)).map((l) => l.employeeId));
  if (outside.size > 0) {
    throw new MockFail("PAY_CORRECTION_PERSON_NOT_IN_RUN",
      "a line names someone outside the run",
      { count: String(outside.size) });
  }
  const onFile = body.lines.some((l) => l.onFile === true);
  if (onFile && fileIsOut(c, run.id)) {
    throw new MockFail("CORRECTION_FILE_ISSUED", "the file is out");
  }
  const id = newId(c.s, "payCorrection");
  const u = signedIn(c);
  const lines: Line[] = body.lines.map((l, i) => ({
    id: newId(c.s, "payCorrectionLine"), position: i + 1,
    employeeId: l.employeeId, kind: l.kind, direction: l.direction,
    amount: l.amount, onFile: l.onFile === true, note: l.note ?? null }));
  const x: Wire = { id, payRunId: run.id, status: "draft",
    reason: body.reason, lines, ...totals(lines), preparedBy: u.id,
    preparedAt: c.now,
    steps: CHAIN.map((s, i) => ({ position: i + 1, who: s.who,
      mfaStepUp: s.mfaStepUp, signedBy: i === 0 ? u.id : null,
      signedAt: i === 0 ? c.now : null })),
    next: 2, decidedBy: null, decidedAt: null, effects: [],
    changesSalaryFile: onFile };
  c.s.payCorrections = [...c.s.payCorrections, x];
  audit(c, "pay-correction.created", x, { count: lines.length });
  return x;
}

function mayCarry(c: Ctx, who: string): boolean {
  const role = signedIn(c).role;
  return who === "hr" ? role === "owner" || role === "hr"
    : role === "owner";
}

/** Net per person; lines that change the file are set apart. */
function effectsOf(x: Wire): WirePayCorrectionEffect[] {
  const net = (ls: readonly Line[]) => {
    const m = new Map<string, bigint>();
    for (const l of ls) {
      const v = bigOf(l.amount);
      m.set(l.employeeId, (m.get(l.employeeId) ?? 0n) +
        (l.direction === "owed-to-person" ? v : -v));
    }
    return [...m].sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0);
  };
  const abs = (n: bigint) => wire(n < 0n ? -n : n);
  const out: WirePayCorrectionEffect[] = [];
  for (const [employeeId, n] of net(x.lines.filter((l) => l.onFile))) {
    if (n === 0n) continue;
    out.push({ kind: "salary-file", employeeId, status: "on-file",
      direction: n > 0n ? "owed-to-person" : "owed-back",
      amount: abs(n), reference: null });
  }
  const ref = `PC${x.id.replace(/-/g, "").slice(0, 12)}`;
  for (const [employeeId, n] of net(x.lines.filter((l) => !l.onFile))) {
    if (n > 0n) {
      out.push({ kind: "rectification", employeeId, status: "pending",
        direction: "owed-to-person", amount: abs(n), reference: null });
    } else if (n < 0n) {
      out.push({ kind: "deduction", employeeId, status: "carried",
        direction: "owed-back", amount: abs(n), reference: ref });
    }
  }
  return out;
}

function draft(c: Ctx, r: WireRequest): Wire {
  const x = find(c, param(r));
  if (x.status !== "draft") {
    throw new MockFail("PAY_CORRECTION_NOT_DRAFT",
      "decided or voided already");
  }
  return x;
}

function signOff(c: Ctx, r: WireRequest): Wire {
  const x = draft(c, r);
  approvedRun(c, x.payRunId);
  const u = signedIn(c);
  if (x.steps.some((s) => s.signedBy === u.id)) {
    throw new MockFail("SOD_VIOLATION", "signed an earlier step");
  }
  const step = x.steps.find((s) => s.position === x.next);
  if (step === undefined) {
    throw new MockFail("PAY_CORRECTION_NOT_DRAFT", "no step waits");
  }
  if (!mayCarry(c, step.who)) {
    throw new MockFail("FORBIDDEN", "the step is not yours");
  }
  if (step.mfaStepUp && !c.mfa) {
    throw new MockFail("MFA_REQUIRED", "a recent code is needed");
  }
  const last = step.position === x.steps.length;
  if (last && x.changesSalaryFile && fileIsOut(c, x.payRunId)) {
    throw new MockFail("CORRECTION_FILE_ISSUED", "the file is out");
  }
  const steps = x.steps.map((s) => s.position === step.position
    ? { ...s, signedBy: u.id, signedAt: c.now } : s);
  const mid: Wire = { ...x, steps, next: last ? null : step.position + 1 };
  audit(c, "pay-correction.step-signed", mid, { signStep: step.position,
    signWho: step.who, signOf: steps.length });
  const done: Wire = !last ? mid : { ...mid, status: "signed-off",
    decidedBy: u.id, decidedAt: c.now, effects: effectsOf(mid) };
  if (last) {
    audit(c, "pay-correction.signed-off", done,
      { count: done.effects.length });
  }
  c.s.payCorrections = replace(c.s.payCorrections, done);
  return done;
}

function close(c: Ctx, r: WireRequest, status: "declined" | "void"): Wire {
  const x = draft(c, r);
  const u = signedIn(c);
  if (status === "void" && u.role !== "owner" && x.preparedBy !== u.id) {
    throw new MockFail("FORBIDDEN", "only the preparer or an owner");
  }
  const next: Wire = { ...x, status, decidedBy: u.id, decidedAt: c.now };
  c.s.payCorrections = replace(c.s.payCorrections, next);
  audit(c, `pay-correction.${status}`, next, { count: x.lines.length });
  return next;
}

function list(c: Ctx, r: WireRequest) {
  const run = findRun(c, param(r));
  const status = (r.query as { status?: string } | undefined)?.status;
  return { items: c.s.payCorrections.filter((x) => x.payRunId === run.id &&
    (status === undefined || x.status === status))
    .sort((a, b) => a.preparedAt < b.preparedAt ? 1 : -1) };
}

export const PAY_CORRECTION_ANSWERS = {
  create, list,
  get: (c: Ctx, r: WireRequest) => find(c, param(r)),
  signOff,
  decline: (c: Ctx, r: WireRequest) => close(c, r, "declined"),
  voidIt: (c: Ctx, r: WireRequest) => close(c, r, "void"),
};
