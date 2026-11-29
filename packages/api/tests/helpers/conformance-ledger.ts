import { randomUUID } from "node:crypto";
import {
  FINANCE_DEFAULTS,
  type FinanceGrant,
  type FinanceSettings,
} from "@payroll/contract";
import { BUILTIN_RULES } from "@payroll/engine";
import { withTenant } from "../../src/db/tenant";
import type { Db } from "../../src/db/db";
import { applyFinanceSettings } from "../../src/ledger/module";
import { reportsFlow } from "./conformance-ledger-reports";
import type { Res } from "./test-app";

type Hitter = (id: string, token: string | null, company: string | null,
  params?: Record<string, string>, body?: unknown,
  extra?: { query?: string; headers?: Record<string, string> })
  => Promise<Res>;

const AT = "2026-03-01T08:00:00.000Z";
const SETTINGS: FinanceSettings = { ...FINANCE_DEFAULTS.bank,
  entities: [{ code: "MAIN", name: "Main entity", nameAr: null,
    mode: "sub-ledger", fiscalYearStart: 1, vatTaxYearEnd: null,
    lockPolicy: "strict", glExportTarget: null,
    apportionmentMethod: null, extMap: {} }] };

export interface LedgerWorld {
  entity: string;
}

async function grant(db: Db, c: string, entity: string, user: string,
  actor: string, g: FinanceGrant): Promise<void> {
  await withTenant(db, { companyId: c, userId: actor }, async (tx) => {
    const id = randomUUID();
    await tx.query(
      `INSERT INTO finance_grants (id, company_id, entity_id, user_id,
         grant_name, expires_at, proposed_by, proposed_at)
       VALUES ($1, $2, $3, $4, $5, '2030-01-01T00:00:00Z', $6, $7)`,
      [id, c, entity, user, g, randomUUID(), AT]);
    await tx.query(
      `UPDATE finance_grants SET status = 'active', decided_by = $2,
         decided_at = $3, step_up_checked = true WHERE id = $1`,
      [id, randomUUID(), AT]);
  });
}

/** An entity with its chart and the grants the flow needs (no route). */
export async function ledgerSetup(db: Db, c: string, ownerId: string,
  owner2Id: string): Promise<LedgerWorld> {
  await withTenant(db, { companyId: c, userId: ownerId }, (tx) =>
    applyFinanceSettings(tx, { companyId: c, userId: ownerId, at: AT,
      newId: () => randomUUID() }, SETTINGS));
  const [e] = await withTenant(db, { companyId: c, userId: ownerId },
    (tx) => tx.query<{ id: string }>(
      "SELECT id FROM ledger_entities WHERE company_id = $1", [c]));
  const entity = e!.id;
  for (const g of ["prepare", "post", "close-period", "manage-rules",
    "audit-read", "view-pay-cost"] as FinanceGrant[]) {
    await grant(db, c, entity, ownerId, ownerId, g);
  }
  for (const g of ["approve", "close-period", "manage-rules"] as
    FinanceGrant[]) await grant(db, c, entity, owner2Id, ownerId, g);
  return { entity };
}

/** One call to every ledger route, after the pay run is approved. */
export async function ledgerFlow(hit: Hitter, w: LedgerWorld, c: string,
  owner: string, owner2: string, runId: string): Promise<void> {
  const q = `?entityId=${w.entity}`;
  await hit("pinPostingWorker", owner, c, {}, {}, { query: q });
  await hit("listPostingRules", owner, c, {}, undefined, { query: q });
  await hit("runPosting", owner, c, {}, undefined, { query: q });
  await hit("listPostingExceptions", owner, c, {}, undefined,
    { query: q });
  const list = await hit("listJournals", owner, c, {}, undefined,
    { query: q });
  await hit("getJournal", owner, c, { id: list.body.items[0].id },
    undefined, { query: q });
  await hit("repostPostingSource", owner, c, {}, { entityId: w.entity,
    sourceType: "pay-run", sourceId: runId });
  await hit("runPosting", owner, c, {}, undefined, { query: q });
  const draft = await hit("createJournalDraft", owner, c, {}, {
    content: { kind: "entry", entityId: w.entity, series: "GJ",
      entryDate: "2026-03-10", sourceType: "manual-adj", sourceId: "adj-1",
      lines: [{ accountCode: "6120", debit: "10.00", credit: "0.00" },
        { accountCode: "2010", debit: "0.00", credit: "10.00" }] } });
  await hit("approveStep", owner2, c, { id: draft.body.approvalId },
    { stepOrder: 1 });
  await hit("postJournalDraft", owner, c, { id: draft.body.id });
  const [rule] = BUILTIN_RULES;
  await hit("proposePostingRule", owner, c, {}, { entityId: w.entity,
    ruleId: "pay-run", event: "pay-run", series: rule!.series,
    effectiveFrom: "2027-01-01", lines: rule!.lines });
  await hit("signOffPostingRule", owner2, c,
    { ruleId: "pay-run", version: "2" }, undefined, { query: q });
  const close = await hit("requestPeriodClose", owner, c, {},
    { entityId: w.entity, period: "2025-12", target: "soft-closed" });
  await hit("approveStep", owner2, c, { id: close.body.approvalId },
    { stepOrder: 1 });
  await hit("listPeriods", owner, c, {}, undefined, { query: q });
  await hit("anchorLedgerHead", owner, c, {}, undefined, { query: q });
  await hit("getLedgerIntegrity", owner, c, {}, undefined, { query: q });
  await reportsFlow(hit, w.entity, c, owner);
}
