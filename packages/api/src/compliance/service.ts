import {
  COMPLIANCE_STATEMENT,
  type ComplianceScore,
  type Period,
} from "@payroll/contract";
import { EngineError, gpssaDeadline, wpsDeadline } from "@payroll/engine";
import { verifyChain } from "../audit/audit";
import type { Db } from "../db/db";
import type { HandlerDeps } from "../deps";
import { filingsOf } from "../deadlines/filings";
import { emiratisationReportFor } from "../emiratisation/report";
import { computeGate } from "../gate/ack";
import type { ReqCtx } from "../http/context";
import { periodBounds } from "../leave/days";
import { dubaiDate } from "../time/dubai";
import { sumExposure, scoreChecks } from "./exposure";
import { buildChecks, type ComplianceFacts } from "./score";

interface LastRun { id: string; year: number; month: number;
  sif_errors: number | null }

async function lastRun(tx: Db, c: string): Promise<LastRun | null> {
  const [r] = await tx.query<LastRun>(`SELECT r.id, r.year, r.month,
      (SELECT s.error_count FROM sif_files s WHERE s.company_id =
        r.company_id AND s.pay_run_id = r.id) AS sif_errors
    FROM pay_runs r WHERE r.company_id = $1 AND r.status = 'approved'
      AND r.kind = 'regular'
    ORDER BY r.year DESC, r.month DESC LIMIT 1`, [c]);
  return r ?? null;
}

/** Mismatch true, all present and equal false, else null. */
async function contractState(tx: Db, deps: HandlerDeps, c: string,
  runId: string): Promise<boolean | null> {
  const g = await computeGate(tx, deps, c, runId);
  if (g.findings.some((f) => f.code === "CONTRACT_MISMATCH")) return true;
  const missing = g.findings.some((f) => f.code ===
    "CONTRACT_FIGURE_MISSING");
  return missing ? null : false;
}

function dated<T>(f: () => T): T | null {
  try {
    return f();
  } catch (e) {
    if (e instanceof EngineError && e.code === "NO_PACK_FOR_DATE") {
      return null;
    }
    throw e;
  }
}

async function hasNationals(tx: Db, c: string, p: Period) {
  const { first, last } = periodBounds(p);
  const r = await tx.query(`SELECT 1 FROM employees WHERE company_id = $1
    AND worker_class = 'uae-national' AND joining_date <= $3
    AND (last_working_date IS NULL OR last_working_date >= $2) LIMIT 1`,
  [c, first, last]);
  return r.length > 0;
}

async function datedFacts(tx: Db, deps: HandlerDeps, c: string,
  p: Period | null): Promise<Pick<ComplianceFacts, "wps" | "gpssa">> {
  if (p === null) return { wps: null, gpssa: null };
  const filings = await filingsOf(tx, deps, c, [p.year]);
  const find = (k: string) => filings.find((f) => f.kind === k &&
    f.period.month === p.month) ?? null;
  const w = dated(() => wpsDeadline(p.year, p.month));
  const g = dated(() => gpssaDeadline(p.year, p.month));
  return {
    wps: w === null ? null : { period: p, dueDate: w.value.dueDate,
      alertFrom: w.value.alertFrom, rule: w.trace[0]!,
      filing: find("wps-salary") },
    gpssa: g === null ? null : { period: p, dueDate: g.value.lastDay,
      alertFrom: null, rule: g.trace.at(-1)!, filing: find("gpssa"),
      applies: await hasNationals(tx, c, p) },
  };
}

/** Loads the facts and scores them (the route and the owner brief). */
export async function computeCompliance(tx: Db, deps: HandlerDeps,
  c: string): Promise<ComplianceScore> {
  const today = dubaiDate(deps.now());
  const run = await lastRun(tx, c);
  const period = run === null ? null : { year: run.year, month: run.month };
  const facts: ComplianceFacts = { today, ...(await datedFacts(tx, deps, c,
    period)),
  lastRun: run === null ? null : { period: period!,
    sifErrorCount: run.sif_errors,
    contractMismatch: await contractState(tx, deps, c, run.id) },
  emiratisation: await emiratisationReportFor(tx, deps, c, today),
  chainOk: (await verifyChain(tx, c)).ok };
  const checks = buildChecks(facts);
  return { asOf: today, checks, score: scoreChecks(checks),
    exposure: sumExposure(checks), statement: COMPLIANCE_STATEMENT };
}

export async function complianceScore(ctx: ReqCtx)
  : Promise<ComplianceScore> {
  return computeCompliance(ctx.tx, ctx.deps, ctx.tenant!.companyId);
}
