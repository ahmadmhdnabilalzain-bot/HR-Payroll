import type {
  EinvoicingReadiness,
  ReadinessBody,
  ReadinessPut,
} from "@payroll/contract";
import type { MonthCount } from "@payroll/engine";
import { canonicalJson } from "../audit/canonical";
import type { Db } from "../db/db";
import type { ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";
import { auditOf, vatAudit } from "../tax/audit";
import { getTaxProfile } from "../tax/profile";
import { dubaiDate } from "../time/dubai";
import { overdueCounts, type OverdueRow } from "./overdue";
import { buildReadiness } from "./readiness-view";

const EMPTY: ReadinessBody = { providerName: null, appointedOn: null,
  contractReference: null, testExchangeOn: null, liveOn: null,
  steps: {} };

type Ctx = ReqCtx<unknown, unknown, unknown, unknown>;

/** Overdue product invoices per month (missing-documents exposure). */
async function overdue(tx: Db, companyId: string, asOf: string)
  : Promise<MonthCount[]> {
  const rows = await tx.query<OverdueRow & { issue_by: string | null;
    accepted_at: string | null }>(
    `SELECT type, issue_by, status, accepted_at FROM einvoices
     WHERE company_id = $1 AND direction = 'outbound'`, [companyId]);
  return overdueCounts(rows.map((r) => ({ type: r.type,
    issueBy: r.issue_by, status: r.status, acceptedOn:
      r.accepted_at === null ? null : dubaiDate(new Date(r.accepted_at)) })),
  asOf);
}

async function stored(tx: Db, companyId: string, lock = false) {
  const [r] = await tx.query<{ version: number; body: ReadinessBody }>(
    `SELECT version, body FROM einvoicing_readiness WHERE company_id = $1
     ${lock ? "FOR UPDATE" : ""}`, [companyId]);
  return r ?? { version: 0, body: EMPTY };
}

export async function getReadiness(ctx: Ctx): Promise<EinvoicingReadiness> {
  const c = ctx.tenant!.companyId;
  const r = await stored(ctx.tx, c);
  const asOf = dubaiDate(ctx.deps.now());
  const profile = await getTaxProfile(ctx.tx, c);
  const view = buildReadiness(profile, r.body, asOf,
    await overdue(ctx.tx, c, asOf));
  const [cur] = await ctx.tx.query<{ stalled_at: string | null }>(
    "SELECT stalled_at FROM einvoice_cursor WHERE company_id = $1", [c]);
  if (cur?.stalled_at != null) view.warnings.push("INBOUND_SYNC_STALLED");
  return { version: r.version, ...view };
}

function changedKeys(before: ReadinessBody, after: ReadinessBody) {
  return (Object.keys(after) as (keyof ReadinessBody)[]).filter((k) =>
    canonicalJson(before[k]) !== canonicalJson(after[k])).sort();
}

/** Owner only; optimistic version; audit names the fields only. */
export async function putReadiness(ctx: ReqCtx<ReadinessPut>)
  : Promise<EinvoicingReadiness> {
  const c = ctx.tenant!.companyId;
  const { expectedVersion, ...body } = ctx.body;
  const before = await stored(ctx.tx, c, true);
  if (before.version !== expectedVersion) {
    throw new ApiError("READINESS_VERSION_CONFLICT");
  }
  const at = ctx.deps.now().toISOString();
  const json = JSON.stringify(body);
  const rows = expectedVersion === 0
    ? await ctx.tx.query(`INSERT INTO einvoicing_readiness (company_id,
        version, body, updated_by, updated_at) VALUES ($1, 1, $2, $3, $4)
        ON CONFLICT (company_id) DO NOTHING RETURNING version`,
    [c, json, ctx.user!.id, at])
    : await ctx.tx.query(`UPDATE einvoicing_readiness SET
        version = version + 1, body = $3, updated_by = $4, updated_at = $5
        WHERE company_id = $1 AND version = $2 RETURNING version`,
    [c, expectedVersion, json, ctx.user!.id, at]);
  if (rows.length !== 1) throw new ApiError("READINESS_VERSION_CONFLICT");
  await vatAudit(ctx.tx, auditOf(ctx, "einvoice.readiness.updated",
    "einvoicing-readiness", null, { changed: changedKeys(before.body,
      body) }));
  return getReadiness(ctx);
}
