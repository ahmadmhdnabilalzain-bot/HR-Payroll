import { fils } from "@payroll/engine";
import { forecastRows } from "@payroll/engine/crm";
import type { CrmOpportunity } from "../api/contract";
import { count, money, text, type Explanation } from
  "../components/explain";
import { hrefOf } from "../demo/route";
import type { Crm } from "./useCrm";

/** `#/crm/<rest>`. */
export const crmHref = (...rest: string[]): string =>
  hrefOf("crm", ...rest);

/** Whole fils as the plain amount text a form field holds. */
export function plain(n: number): string {
  const whole = Math.trunc(n / 100);
  return `${whole}.${String(n - whole * 100).padStart(2, "0")}`;
}

export const companyName = (crm: Crm, id: string | null): string =>
  crm.w.companies.find((c) => c.id === id)?.name ?? "";

/**
 * The explain drawer's working for a weighted forecast over `opps`:
 * one line per open item (value times its stage's chance), then the
 * total, which is exactly what the screen shows. `undefined` when no
 * open item counts (the figure is then a plain zero).
 */
export function forecastExplain(crm: Crm, opps: CrmOpportunity[],
  id: string, subject: string): Explanation | undefined {
  const { say } = crm;
  const rows = forecastRows(opps.map((o) => ({ id: o.id, stage: o.stage,
    value: o.value })), crm.tpl.stages).filter((r) =>
    crm.stage(r.stage)?.kind === "open")
    .sort((a, c) => c.weighted - a.weighted || a.id.localeCompare(c.id));
  if (rows.length === 0) return undefined;
  const total = fils(BigInt(rows.reduce((a, r) => a + r.weighted, 0)));
  return {
    id, title: say("pipe.ex.title"), subject,
    summary: say("pipe.ex.summary"),
    result: { label: say("pipe.ex.result"), value: money(total) },
    inputs: [{ label: say("pipe.ex.items"), value: count(rows.length,
      say("pipe.ex.itemsText", { n: rows.length })),
    from: say("pipe.ex.from") }],
    rules: [{ text: say("pipe.ex.rule"), status: "convention",
      statusLabel: null, citation: say("pipe.ex.cite") }],
    steps: [...rows.map((r) => ({
      text: say("pipe.ex.row", { name: opps.find((o) => o.id === r.id)
        ?.name ?? r.id, p: r.probability }),
      value: money(fils(BigInt(r.weighted))), op: "add" as const })),
    { text: say("pipe.ex.total"), value: money(total),
      op: "total" as const }],
    notComputed: [say("pipe.ex.left")], scope: say("pipe.ex.scope"),
  };
}

/** The working for a renewal date: won day, term, reminder. */
export function dueExplain(crm: Crm, id: string, wonOn: string,
  term: number, remind: number, dueOn: string, remindOn: string,
): Explanation {
  const { say } = crm;
  return {
    id, title: say("pipe.ex.due"), subject: crm.day(wonOn),
    summary: say("pipe.ex.dueSummary"),
    result: { label: say("pipe.ex.due"), value: text(crm.day(dueOn)) },
    inputs: [
      { label: say("pipe.ex.wonOn"), value: text(crm.day(wonOn)),
        from: say("pipe.ex.from") },
      { label: say("pipe.ex.term"), value: count(term,
        say("pipe.ex.termText", { n: term })),
      from: say("pipe.ex.dueCite") },
      { label: say("pipe.ex.remind"), value: count(remind,
        say("pipe.ex.remindText", { n: remind })),
      from: say("pipe.ex.dueCite") }],
    rules: [{ text: say("pipe.ex.dueRule"), status: "convention",
      statusLabel: null, citation: say("pipe.ex.dueCite") }],
    steps: [{ text: say("pipe.ex.dueStep", { date: crm.day(dueOn) }) },
      { text: say("pipe.ex.remindStep", { date: crm.day(remindOn) }) }],
    notComputed: [say("pipe.ex.dueLeft")], scope: say("pipe.ex.scope"),
  };
}
