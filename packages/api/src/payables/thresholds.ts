import type { ThresholdSettingsSet } from "@payroll/contract";
import type { z } from "zod";
import { appendAudit } from "../audit/audit";
import { CodedError } from "../coded-error";
import type { Db } from "../db/db";
import type { Stamp } from "../ledger/grants";
import { signedWire } from "../ledger/month-end-read";
import { assertGrant, type Principal } from "../ledger/principal";
import { fromWire, wire } from "./support";

export type ThresholdSettingsIn = z.infer<typeof ThresholdSettingsSet>;

interface SettingsRow {
  window_months: number | null;
  bank_letter_fils: string | null;
  high_total_fils: string | null;
  small_invoice_fils: string | null;
  version: number;
  updated_at: string | null;
}

export interface ThresholdSettings {
  entityId: string;
  windowMonths: number | null;
  bankLetter: string | null;
  highTotal: string | null;
  smallInvoice: string | null;
  version: number;
  updatedAt: string | null;
}

const money = (v: string | null) => v === null ? null : wire(BigInt(v));

/** The entity's settings; every figure null until a person enters it. */
export async function loadThresholds(tx: Db, companyId: string,
  entityId: string): Promise<ThresholdSettings> {
  const [r] = await tx.query<SettingsRow>(
    `SELECT window_months, bank_letter_fils::text, high_total_fils::text,
       small_invoice_fils::text, version, updated_at
     FROM supplier_threshold_settings
     WHERE company_id = $1 AND entity_id = $2`, [companyId, entityId]);
  return { entityId, windowMonths: r?.window_months ?? null,
    bankLetter: money(r?.bank_letter_fils ?? null),
    highTotal: money(r?.high_total_fils ?? null),
    smallInvoice: money(r?.small_invoice_fils ?? null),
    version: r?.version ?? 0,
    updatedAt: r === undefined ? null : new Date(r.updated_at!)
      .toISOString() };
}

/**
 * The company's own figures for the supplier test. No figure ships with
 * the product: each is what a person enters. Needs `manage-rules`.
 * The audit entry names the entity and no amount.
 */
export async function saveThresholds(tx: Db, p: Principal, s: Stamp,
  i: ThresholdSettingsIn): Promise<void> {
  assertGrant(p, "manage-rules");
  if (i.entityId !== p.entityId) {
    throw new CodedError("ENTITY_MISMATCH", "Wrong entity for this caller");
  }
  const fils = (v: string | null) => v === null ? null
    : fromWire(v).toString();
  await tx.query(
    `INSERT INTO supplier_threshold_settings (company_id, entity_id,
       window_months, bank_letter_fils, high_total_fils,
       small_invoice_fils, version, updated_by, updated_at)
     VALUES ($1, $2, $3, $4, $5, $6, 1, $7, $8)
     ON CONFLICT (company_id, entity_id) DO UPDATE SET
       window_months = EXCLUDED.window_months,
       bank_letter_fils = EXCLUDED.bank_letter_fils,
       high_total_fils = EXCLUDED.high_total_fils,
       small_invoice_fils = EXCLUDED.small_invoice_fils,
       version = supplier_threshold_settings.version + 1,
       updated_by = EXCLUDED.updated_by,
       updated_at = EXCLUDED.updated_at`,
    [p.companyId, p.entityId, i.windowMonths, fils(i.bankLetter),
      fils(i.highTotal), fils(i.smallInvoice), p.userId, s.at]);
  await appendAudit(tx, { companyId: p.companyId, at: s.at,
    actorUserId: p.userId, action: "payables.thresholds-set",
    entityType: "entity", entityId: p.entityId, data: {} });
}

export type ThresholdFlag = "bank-letter-needed" | "high-total"
  | "not-computed";

export interface ThresholdRow {
  supplierId: string;
  supplierName: string;
  total: string;
  bills: number;
  bankLetterOnFile: boolean;
  flags: ThresholdFlag[];
}

export interface ThresholdTest {
  computed: boolean;
  reason: string | null;
  settings: ThresholdSettings;
  rows: ThresholdRow[];
  note: string;
}

export const THRESHOLD_NOTE = "A flag asks for an extra step by a " +
  "person. The figures are the company's own: none is built in. A " +
  "total above a figure means strictly more than it.";

interface Sql {
  supplier_id: string;
  name: string;
  total: string;
  bills: number;
  letter: boolean;
}

/**
 * The supplier threshold test. For each supplier: the sum of its booked
 * bills (stored gross totals, a credit note as minus) in the rolling
 * window ending at `asOf`, read against the company's figures. A total
 * above the bank-letter figure needs a verified bank letter on file;
 * above the high figure it loses the small-invoice exception. With the
 * window or the bank-letter figure missing it says "not computed" and
 * names the reason; it never falls back to a number of its own.
 */
export async function supplierThresholdTest(tx: Db, companyId: string,
  entityId: string, asOf: string): Promise<ThresholdTest> {
  const settings = await loadThresholds(tx, companyId, entityId);
  if (settings.windowMonths === null || settings.bankLetter === null) {
    return { computed: false, settings, rows: [], note: THRESHOLD_NOTE,
      reason: settings.windowMonths === null
        ? "The window in months has not been entered."
        : "The bank-letter figure has not been entered." };
  }
  const rows = await tx.query<Sql>(
    `SELECT b.supplier_id, s.name,
       SUM(CASE WHEN b.kind = 'credit-note' THEN -b.gross_total
         ELSE b.gross_total END)::text AS total,
       COUNT(*)::int AS bills,
       EXISTS (SELECT 1 FROM supplier_verifications v
         WHERE v.company_id = b.company_id AND v.supplier_id = b.supplier_id
           AND v.outcome = 'verified' AND v.method = 'bank-letter'
           AND (v.checked_at AT TIME ZONE 'UTC')::date <= $3::date)
         AS letter
     FROM bills b JOIN suppliers s
       ON s.company_id = b.company_id AND s.id = b.supplier_id
     WHERE b.company_id = $1 AND b.entity_id = $2 AND b.status = 'booked'
       AND b.currency = 'AED'
       AND (b.booked_at AT TIME ZONE 'UTC')::date <= $3::date
       AND COALESCE(b.issue_date, (b.booked_at AT TIME ZONE 'UTC')::date)
         <= $3::date
       AND COALESCE(b.issue_date, (b.booked_at AT TIME ZONE 'UTC')::date)
         > ($3::date - make_interval(months => $4))::date
     GROUP BY b.company_id, b.supplier_id, s.name
     ORDER BY s.name, b.supplier_id`,
    [companyId, entityId, asOf, settings.windowMonths]);
  const letterFils = fromWire(settings.bankLetter);
  const highFils = settings.highTotal === null ? null
    : fromWire(settings.highTotal);
  return { computed: true, reason: null, settings, note: THRESHOLD_NOTE,
    rows: rows.map((r): ThresholdRow => {
      const total = BigInt(r.total);
      const flags: ThresholdFlag[] = [];
      if (total > letterFils && !r.letter) flags.push("bank-letter-needed");
      if (highFils !== null && total > highFils) flags.push("high-total");
      return { supplierId: r.supplier_id, supplierName: r.name,
        total: signedWire(total), bills: r.bills,
        bankLetterOnFile: r.letter, flags };
    }) };
}
