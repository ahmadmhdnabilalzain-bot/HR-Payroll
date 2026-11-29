import type { PdfCell, PdfDoc, PdfSection } from "../pdf";
import { tenantConfig } from "../tenant/tenant";
import {
  AGENT_BASIS,
  AGENT_MONTH_TEXT,
  AGENT_NOT_MODELLED,
  KIND_WORD,
  totals,
  type AgentStatement,
} from "./source";
import { agentStatus, type AgentMonth } from "./state";

/**
 * The statement and the list as PDF documents. The same document feeds
 * "Download PDF" and the CSV and Excel files beside it, and the letter
 * head is the tenant's own. A statement is a record under the written
 * plan: it says what is owed, not that anything was paid.
 */
const word = (m: AgentMonth | undefined): string => ({
  open: "Not prepared", waiting: "Waiting for sign-off",
  signed: "Signed off", declined: "Declined",
  booked: "Booked for payment" })[agentStatus(m)];

const planOf = (days: number): PdfSection => ({ heading: "The plan",
  paragraphs: [AGENT_BASIS, `A policy cancelled within ${days} ` +
    "days of its start gives its commission back.", AGENT_NOT_MODELLED] });

/** One payee's statement. */
export function statementDoc(st: AgentStatement, month: AgentMonth |
  undefined, days: number): PdfDoc {
  const who = `${KIND_WORD[st.payee.kind]} ${st.payee.name}`;
  const sections: PdfSection[] = [
    { heading: "By line of business", table: {
      columns: ["Line", "Premium collected", "Rate", "Commission"],
      rows: st.lines.map((l): PdfCell[] => [l.label, { fils: l.premium },
        `${Number(l.rateBps) / 100}%`, { fils: l.commission }]),
      total: ["Total", { fils: st.collected }, "",
        { fils: st.commission }] } },
    ...(st.clawbacks.length === 0 ? [] : [{ heading: "Cancelled policies",
      table: { columns: ["Policy", "Line", "Days in force",
        "Premium given back", "Commission given back"],
      rows: st.clawbacks.map((c): PdfCell[] => [c.ref, c.line,
        c.daysInForce, { fils: c.premium }, c.inWindow
          ? { fils: c.amount } : "Outside the window"]) } }]),
    { kvs: [["Commission", { fils: st.commission }],
      ["Given back on cancelled policies", { fils: st.clawback }],
      ["Balance carried in", { fils: st.carriedIn }],
      ["Recorded as owed to the payee", { fils: st.payable }],
      ["Balance carried to the next statement",
        { fils: st.carriedOut }]] },
    planOf(days),
  ];
  return { kind: "statement", title: `Commission statement, ${who}`,
    subtitle: `${AGENT_MONTH_TEXT}. ${word(month)}.`,
    meta: [["Payee reference", st.payee.reference]], sections };
}

/** Every payee's line for the month. */
export function listDoc(rows: readonly AgentStatement[],
  month: AgentMonth | undefined, days: number): PdfDoc {
  const t = totals(days);
  return { kind: "list", landscape: true,
    title: `Agent and broker commission, ${AGENT_MONTH_TEXT}`,
    subtitle: `${tenantConfig().identity.name}. ${word(month)}.`,
    sections: [{ table: {
      columns: ["Payee", "Kind", "Premium collected", "Commission",
        "Given back", "Balance carried in", "Recorded as owed",
        "Carried forward"],
      rows: rows.map((s): PdfCell[] => [s.payee.name,
        KIND_WORD[s.payee.kind], { fils: s.collected },
        { fils: s.commission }, { fils: s.clawback },
        { fils: s.carriedIn }, { fils: s.payable },
        { fils: s.carriedOut }]),
      total: ["Total", "", { fils: t.collected },
        { fils: t.commission }, { fils: t.clawback }, "",
        { fils: t.payable }, { fils: t.carriedOut }] } }, planOf(days)] };
}
