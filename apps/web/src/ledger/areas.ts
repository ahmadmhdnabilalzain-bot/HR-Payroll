// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import type { Area } from "../nav/types";
import { meOf } from "../payrun/flow/view";
import { personFor } from "../demo/time-off";
import { waitingMapAsks } from "./mapLog";
import { waitingAsks } from "./periods";
import { waitingJournals } from "./state";

const OFFICE = ["hr", "gm"] as const;
const at = (...rest: string[]) => ({ section: "ledger" as const, rest });

/**
 * The ledger's pages. Five sit in Reports under "Finance links" and
 * open for HR and the General manager only: the IT manager sees no pay,
 * and every page is under an area route, so the route guard refuses it
 * for anyone else. A finance seat (nav/seats.ts) is added there, not
 * here: that list is shared. The sixth, Expense accounts, sits in Setup
 * (Pay rules) with a route under the ledger, so Setup.tsx is not touched;
 * `noIt` keeps the IT manager out of it as out of the others.
 */
export const AREAS: readonly Area[] = [
  { id: "ledger.journals", section: "reports", group: "finance",
    label: { en: "Journals", ar: "القيود" },
    status: "live", archetype: "custom", roles: OFFICE, noIt: true,
    route: at("journals"),
    count: ({ data, state }) => {
      if (state.role !== "gm") return null;
      const me = meOf(data, state);
      const n = waitingJournals(state.ledgerLog).filter((j) =>
        j.by !== me).length + waitingAsks(state.ledgerLog).filter((a) =>
        a.by !== me).length;
      return n === 0 ? null : n;
    },
    blurb: "What was posted to the books, and what waits to be.",
    keywords: "ledger journal entry post reverse manual debit credit " +
      "books accounting finance sign off posted" },
  { id: "ledger.chart", section: "reports", group: "finance",
    label: { en: "Chart of accounts", ar: "دليل الحسابات" },
    status: "live", archetype: "custom", roles: OFFICE, noIt: true,
    route: at("accounts"),
    blurb: "The accounts the books use, payroll accounts marked.",
    keywords: "chart of accounts account codes ledger by account " +
      "payroll accounts 2110 5010 liability expense" },
  { id: "ledger.trial", section: "reports", group: "finance",
    label: { en: "Trial balance", ar: "ميزان المراجعة" },
    status: "live", archetype: "custom", roles: OFFICE, noIt: true,
    route: at("trial"),
    blurb: "Every account with its debits and credits, which balance.",
    keywords: "trial balance debits credits totals balance ledger " +
      "accounts finance" },
  { id: "ledger.matrix", section: "reports", group: "finance",
    label: { en: "Posting matrix", ar: "مصفوفة الترحيل" },
    status: "live", archetype: "custom", roles: OFFICE, noIt: true,
    route: at("matrix"),
    blurb: "Which event posts to which accounts.",
    keywords: "posting matrix rules event pay run pay file " +
      "settlement expense accounts debit credit" },
  { id: "ledger.periods", section: "reports", group: "finance",
    label: { en: "Periods and close", ar: "الفترات والإقفال" },
    status: "live", archetype: "custom", roles: OFFICE, noIt: true,
    route: at("periods"),
    count: ({ data, state }) => {
      if (state.role !== "gm") return null;
      const me = meOf(data, state);
      const n = waitingAsks(state.ledgerLog).filter((a) =>
        a.by !== me).length;
      return n === 0 ? null : n;
    },
    blurb: "Open, soft-closed and closed months, and who signs a close.",
    keywords: "periods close month end lock soft closed reopen " +
      "second person sign off" },
  { id: "ledger.expense-map", section: "setup", group: "pay",
    label: { en: "Expense accounts", ar: "حسابات المصروفات" },
    status: "live", archetype: "custom", roles: OFFICE, noIt: true,
    route: at("expense-map"),
    count: ({ data, state }) => {
      if (state.role !== "gm") return null;
      const me = personFor(data, state.role);
      const n = waitingMapAsks(state.ledgerLog).filter((a) =>
        a.by !== me).length;
      return n === 0 ? null : n;
    },
    blurb: "Which ledger account each kind of expense claim posts to.",
    keywords: "expense claim category account map ledger vat code " +
      "receipt reimbursement posting setup per client" },
];
