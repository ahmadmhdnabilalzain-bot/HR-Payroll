// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import { personFor } from "../demo/time-off";
import type { Area, NavCtx } from "../nav/types";
import { waitingFor } from "./work";

const OFFICE = ["hr", "gm"] as const;
const at = (...rest: string[]) => ({ section: "payables" as const, rest });

const count = (pick: "bills" | "changes" | "batches") =>
  (c: NavCtx): number | null => {
    const n = waitingFor(c.state, personFor(c.data, c.state.role))[pick]
      .length;
    return n === 0 ? null : n;
  };

/**
 * Supplier payables: suppliers with their payment accounts, supplier bills,
 * payment batches and the account statement check. HR enters and the
 * General manager signs off, or the other way round: the person who
 * enters never signs off their own. The counts are their own numbers
 * (what waits for this person); none of these ids is a decision in the
 * approvals inbox, so "Waiting for a decision" never moves. The finance
 * seats join once nav/seats.ts lists these ids for them (LEDGER 24ax).
 */
export const AREAS: readonly Area[] = [
  { id: "payables.suppliers", section: "pay", group: "month",
    label: { en: "Suppliers", ar: "الموردون" }, status: "live",
    archetype: "custom", roles: OFFICE, route: at("suppliers"),
    count: count("changes"), keywords: "supplier suppliers vendor vendors " +
      "trn payment accounts iban change sign off payables" },
  { id: "payables.bills", section: "pay", group: "month",
    label: { en: "Supplier bills", ar: "فواتير الموردين" },
    status: "live", archetype: "custom", roles: OFFICE, route: at("bills"),
    count: count("bills"), keywords: "supplier bills invoice invoices " +
      "payables vat booked draft duplicate document read" },
  { id: "payables.payments", section: "pay", group: "month",
    label: { en: "Supplier payments", ar: "مدفوعات الموردين" },
    status: "live", archetype: "custom", roles: OFFICE,
    route: at("payments"), count: count("batches"),
    keywords: "supplier payments payment batch pay bills mark as paid " +
      "sign off" },
  { id: "payables.statement", section: "pay", group: "month",
    label: { en: "Supplier statement check", ar: "مطابقة مدفوعات الموردين" },
    status: "live", archetype: "custom", roles: OFFICE, route: at("statement"),
    keywords: "supplier account statement check reconciliation paid " +
      "confirmed matched not on statement" },
];
