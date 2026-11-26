import {
  VAT201_LAYOUT_NOTE,
  VAT_EXPORT_NOTE,
  type DocumentRegister,
  type Vat201Export,
  type VatReturn,
} from "@payroll/contract";
import { fils } from "@payroll/engine";
import { toMoney } from "../db/money";
import { toCsvLines } from "../http/csv";
import type { DocRow } from "./ledger-read";
import { boxOf, totalLabel } from "./to-engine";

/** Pure: the filing-ready export (no FTA format exists; Ruling 15). */
export function vat201Json(ret: VatReturn, profile: { trn: string;
  legalName: string }): Vat201Export {
  return { schema: "payroll.vat201.v1", trn: profile.trn,
    legalName: profile.legalName, periodStart: ret.periodStart,
    periodEnd: ret.periodEnd, dueDate: ret.dueDate, boxes: ret.boxes,
    box12: ret.box12, box13: ret.box13, box14: ret.box14,
    box15: ret.box15, documentCount: ret.documentCount,
    snapshotHash: ret.snapshotHash, completeness: ret.completeness,
    layout: VAT201_LAYOUT_NOTE, note: VAT_EXPORT_NOTE };
}

const yesNo = (b: boolean | null) => b === null ? null : b ? "yes" : "no";

/** Notes on lines 1 and 2, then the boxes; 12 to 15 last. */
export function vat201Csv(ret: VatReturn): string {
  const rows = ret.boxes.map((b) => [b.box, b.emirate, b.guideLabel,
    b.amount, b.vat, b.adjustment]);
  const total = (box: "12" | "13" | "14", v: string | null) =>
    [box, null, totalLabel(box), null, v, null];
  rows.push(total("12", ret.box12), total("13", ret.box13),
    total("14", ret.box14),
    ["15", null, totalLabel("15"), yesNo(ret.box15), null, null]);
  return toCsvLines([VAT_EXPORT_NOTE, VAT201_LAYOUT_NOTE],
    ["box", "emirate", "label", "amount", "vat", "adjustment"], rows);
}

const money = (v: bigint | null) => v === null ? null
  : toMoney(fils(BigInt(v)));

/** The supporting document register of the return's period. */
export function documentRegister(periodStart: string,
  docs: readonly DocRow[]): DocumentRegister {
  return { periodStart, note: VAT_EXPORT_NOTE, rows: docs.map((d) => ({
    documentId: d.id, direction: d.direction, kind: d.kind,
    documentNumber: d.document_number, taxDate: d.tax_date,
    counterpartyName: d.counterparty_name,
    counterpartyTrn: d.counterparty_trn, treatment: d.treatment,
    emirate: d.emirate, net: money(d.net)!, vat: money(d.vat)!,
    claimedVat: money(d.claimed_vat), box: boxOf(d) })) };
}

const REGISTER_HEADER = ["documentId", "direction", "kind",
  "documentNumber", "taxDate", "counterpartyName", "counterpartyTrn",
  "treatment", "emirate", "net", "vat", "claimedVat", "box"];

export function documentRegisterCsv(reg: DocumentRegister): string {
  return toCsvLines([VAT_EXPORT_NOTE], REGISTER_HEADER, reg.rows.map((r) =>
    [r.documentId, r.direction, r.kind, r.documentNumber, r.taxDate,
      r.counterpartyName, r.counterpartyTrn, r.treatment, r.emirate,
      r.net, r.vat, r.claimedVat, r.box]));
}
