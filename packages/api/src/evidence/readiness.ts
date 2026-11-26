import type {
  EvidenceCategory,
  Period,
  ReadinessItem,
  ReadinessItemId,
} from "@payroll/contract";

/**
 * Pure: the audit-readiness checklist (a product checklist, not a
 * legal list). Auto items are computed from records; manual items
 * are done when confirmed with current evidence of their category.
 */

/** Product default, not law: a pack counts as recent for 90 days. */
export const PACK_RECENT_DAYS = 90;

export interface ReadinessFacts {
  today: string;
  wpsEmployerSet: boolean;
  active: { bankComplete: boolean; hasContractFigure: boolean;
    hasMohreDoc: boolean }[];
  /** Each of the last 12 closed months from the first run on. */
  months: { period: Period; approved: boolean; sifClean: boolean;
    salaryRecorded: boolean }[];
  chainOk: boolean;
  lastPackOn: string | null;
  confirmations: { itemId: ReadinessItemId; evidenceIds: string[];
    by: string; at: string }[];
  currentEvidence: { id: string; category: EvidenceCategory }[];
}

const MANUAL: Partial<Record<ReadinessItemId, EvidenceCategory>> = {
  "trade-licence-on-file": "trade-licence",
  "establishment-card-on-file": "establishment-card",
};

export const isManual = (id: ReadinessItemId) => MANUAL[id] !== undefined;

const LABELS: Record<ReadinessItemId, string> = {
  "wps-employer-set": "WPS employer details are set",
  "bank-details-complete": "Every active employee has bank and labour ids",
  "contract-figures-entered": "Every active employee has a contract figure",
  "pay-runs-approved": "Each recent month has an approved pay run",
  "sif-files-clean": "Each recent pay run has a clean salary file",
  "salary-payments-recorded": "Each recent month has a salary payment " +
    "recorded",
  "audit-chain-verifies": "The audit log hash chain verifies",
  "trade-licence-on-file": "Trade licence is on file",
  "establishment-card-on-file": "Establishment card is on file",
  "contracts-on-file": "Every active employee has a contract on file",
  "inspection-pack-recent": `An inspection pack from the last ` +
    `${PACK_RECENT_DAYS} days`,
};

type Partial0 = Pick<ReadinessItem, "status" | "detail">;

const count = (n: number, m: number): Partial0 =>
  ({ status: n === m ? "done" : "open", detail: `${n} of ${m}` });

function monthly(f: ReadinessFacts,
  key: "approved" | "sifClean" | "salaryRecorded"): Partial0 {
  if (f.months.length === 0) return { status: "not-applicable", detail: null };
  return count(f.months.filter((m) => m[key]).length, f.months.length);
}

function daysBetween(a: string, b: string): number {
  return Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000);
}

function auto(id: ReadinessItemId, f: ReadinessFacts): Partial0 {
  const act = f.active;
  switch (id) {
    case "wps-employer-set":
      return { status: f.wpsEmployerSet ? "done" : "open", detail: null };
    case "bank-details-complete":
      return count(act.filter((e) => e.bankComplete).length, act.length);
    case "contract-figures-entered":
      return count(act.filter((e) => e.hasContractFigure).length,
        act.length);
    case "contracts-on-file":
      return count(act.filter((e) => e.hasMohreDoc).length, act.length);
    case "pay-runs-approved": return monthly(f, "approved");
    case "sif-files-clean": return monthly(f, "sifClean");
    case "salary-payments-recorded": return monthly(f, "salaryRecorded");
    case "audit-chain-verifies":
      return { status: f.chainOk ? "done" : "open", detail: null };
    default: {
      const recent = f.lastPackOn !== null &&
        daysBetween(f.lastPackOn, f.today) <= PACK_RECENT_DAYS;
      return { status: recent ? "done" : "open", detail: f.lastPackOn };
    }
  }
}

function manual(id: ReadinessItemId, f: ReadinessFacts): ReadinessItem {
  const cat = MANUAL[id]!;
  const c = f.confirmations.find((x) => x.itemId === id);
  const live = new Set(f.currentEvidence.filter((e) => e.category === cat)
    .map((e) => e.id));
  const ok = c !== undefined && c.evidenceIds.length > 0 &&
    c.evidenceIds.every((e) => live.has(e));
  return { id, label: LABELS[id], kind: "manual",
    status: ok ? "done" : "open", detail: null,
    evidenceIds: c?.evidenceIds ?? [], confirmedBy: c?.by ?? null,
    confirmedAt: c?.at ?? null };
}

export function evaluateReadiness(f: ReadinessFacts): ReadinessItem[] {
  return (Object.keys(LABELS) as ReadinessItemId[]).map((id) =>
    isManual(id) ? manual(id, f) : { id, label: LABELS[id], kind: "auto",
      ...auto(id, f), evidenceIds: [], confirmedBy: null,
      confirmedAt: null });
}

export function summarise(items: ReadinessItem[]) {
  const n = (s: ReadinessItem["status"]) =>
    items.filter((i) => i.status === s).length;
  return { done: n("done"), open: n("open"),
    notApplicable: n("not-applicable") };
}
