import type { InvoiceDraftHandoff } from "./handoff";
import { SEED_SIGNED } from "./seed";
import type { BillEntry, BillStamp } from "./types";

/**
 * The billing slice of the demo store. The projects, rates and the
 * seeded hours are fixed demo data (seed.ts); the store holds only what
 * people do: hours logged, sheets signed off and the draft hand-over
 * records. Every action carries its own date (the demo's), and none
 * posts anything outside this module.
 */
export interface BillingSlice {
  /** Hours logged in the demo, oldest first. */
  billLogs: BillEntry[];
  /** Sheets (`employee|month`) signed off in the demo. */
  billSigned: Record<string, BillStamp>;
  /** The hand-over records, newest first. */
  billDrafts: InvoiceDraftHandoff[];
  billSeq: number;
}

export type BillingAction =
  | { type: "bill-log"; entry: Omit<BillEntry, "id"> }
  | { type: "bill-unlog"; id: string }
  | { type: "bill-sign"; key: string; stamp: BillStamp }
  | { type: "bill-unsign"; key: string }
  | { type: "bill-draft"; draft: InvoiceDraftHandoff }
  | { type: "bill-hand"; id: string; stamp: BillStamp }
  | { type: "bill-withdraw"; id: string; stamp: BillStamp };

export const BILLING_TYPES = { "bill-log": true, "bill-unlog": true,
  "bill-sign": true, "bill-unsign": true, "bill-draft": true,
  "bill-hand": true, "bill-withdraw": true } as const;

export const BILLING_INITIAL: BillingSlice = { billLogs: [],
  billSigned: {}, billDrafts: [], billSeq: 1 };

/** The id the next draft record takes. */
export const draftId = (seq: number): string =>
  `INV-D-${String(seq).padStart(3, "0")}`;

/** A sheet is signed off when it was at the start or in the demo. */
export const isSigned = (s: Pick<BillingSlice, "billSigned">,
  key: string): boolean => SEED_SIGNED.has(key) || key in s.billSigned;

const sheetOf = (e: Pick<BillEntry, "employeeId" | "date">): string =>
  `${e.employeeId}|${e.date.slice(0, 7)}`;

/** A draft that still stands for a project and month. */
export const standing = (s: Pick<BillingSlice, "billDrafts">,
  projectId: string, period: string): InvoiceDraftHandoff | undefined =>
  s.billDrafts.find((d) => d.project.id === projectId &&
    d.period === period && d.status !== "withdrawn");

export function reduceBilling<S extends BillingSlice>(s: S,
  a: BillingAction): S {
  switch (a.type) {
    case "bill-log": {
      if (a.entry.minutes <= 0 || isSigned(s, sheetOf(a.entry))) return s;
      return { ...s, billSeq: s.billSeq + 1, billLogs: [...s.billLogs,
        { ...a.entry, id: `L-${s.billSeq}` }] };
    }
    case "bill-unlog": {
      const e = s.billLogs.find((x) => x.id === a.id);
      if (e === undefined || isSigned(s, sheetOf(e))) return s;
      return { ...s, billLogs: s.billLogs.filter((x) => x.id !== a.id) };
    }
    case "bill-sign": {
      if (isSigned(s, a.key)) return s;
      return { ...s, billSigned: { ...s.billSigned, [a.key]: a.stamp } };
    }
    case "bill-unsign": {
      if (!(a.key in s.billSigned)) return s;
      const { [a.key]: _gone, ...rest } = s.billSigned;
      return { ...s, billSigned: rest };
    }
    case "bill-draft": {
      const d = a.draft;
      if (standing(s, d.project.id, d.period) !== undefined) return s;
      const id = draftId(s.billSeq);
      return { ...s, billSeq: s.billSeq + 1,
        billDrafts: [{ ...d, id }, ...s.billDrafts] };
    }
    case "bill-hand":
      return move(s, a.id, "draft", (d) => ({ ...d,
        status: "handed-over", handedBy: a.stamp.by,
        handedOn: a.stamp.on }));
    case "bill-withdraw":
      return move(s, a.id, ["draft", "handed-over"], (d) => ({ ...d,
        status: "withdrawn", withdrawnBy: a.stamp.by,
        withdrawnOn: a.stamp.on }));
  }
}

function move<S extends BillingSlice>(s: S, id: string,
  from: InvoiceDraftHandoff["status"] | InvoiceDraftHandoff["status"][],
  to: (d: InvoiceDraftHandoff) => InvoiceDraftHandoff): S {
  const ok = Array.isArray(from) ? from : [from];
  const d = s.billDrafts.find((x) => x.id === id);
  if (d === undefined || !ok.includes(d.status)) return s;
  return { ...s, billDrafts: s.billDrafts.map((x) =>
    x.id === id ? to(x) : x) };
}
