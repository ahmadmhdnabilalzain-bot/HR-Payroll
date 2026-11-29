import type { Draft } from "../../demo/intel-state";
import type {
  WfPerson,
  WfSeed,
} from "../../demo/data/intel-workforce-types";
import type { PdfCell, PdfDoc, PdfSection } from "../../pdf/types";
import { dayText } from "./dates";
import {
  bpsText,
  isNeeds,
  type Needs,
  type Option,
  type Position,
  type ScenarioOut,
} from "./emirati";
import { gapText, METHOD, NATIONALITY_NOTE, type EquityRow }
  from "./equity";
import type { MergeOut } from "./merge";
import { STATUS_WORD } from "./rules";
import type { WhatIfOut } from "./whatif";
import { EXIT_WORDS } from "./whatif";

/**
 * The module's documents as data: one builder each for the PDF (with the
 * letterhead), the CSV and the Excel file. The files are made from the
 * same rows as the screen, so a file never shows more than the screen.
 * Amounts are fils cells, so Hide amounts masks them in every file.
 */

const NOT_ADVICE = "Planning figures from the rules as read, with each " +
  "rule's status. Not legal advice, and no forecast of any outcome.";

export function whatIfDoc(p: WfPerson, out: WhatIfOut, kindWord: string,
  asOf: string): PdfDoc {
  return { kind: "report", landscape: true,
    title: "Labour-law what-if", subtitle: kindWord,
    meta: [["Person", `${p.name} (${p.number})`],
      ["Scenario", out.mode === "end" ? kindWord : "Change of pay or hours"],
      ["As at", dayText(asOf)], ["Items missing", out.missing]],
    sections: [
      { paragraphs: [NOT_ADVICE] },
      { heading: "Figures", table: { columns: ["Figure", "Amount",
        "Result", "Rule status", "Rule"],
      align: ["start", "end", "start", "start", "start"],
      rows: out.figures.map((f): PdfCell[] => [f.label,
        f.money === null ? "" : { fils: f.money }, f.text,
        STATUS_WORD[f.status], f.citation]) } },
      { heading: "Rules checklist", table: { columns: ["Step", "State",
        "Rule status"], rows: out.checklist.map((c): PdfCell[] =>
        [c.text, c.state, STATUS_WORD[c.status]]) } },
      ...(out.reasons.length === 0 ? [] : [{ heading: "Not worked out",
        paragraphs: out.reasons }])] };
}

export function kindWordOf(kind: keyof typeof EXIT_WORDS): string {
  return EXIT_WORDS[kind];
}

export function emiratiDoc(settings: { target: string; source: string;
  rule: string; regime: string; sector?: boolean }, before: Position | Needs,
scen: ScenarioOut | Needs | null, opts: Option[] | Needs,
asOf: string, extra: PdfSection[] = []): PdfDoc {
  const rows: PdfCell[][] = [];
  if (!isNeeds(before)) {
    rows.push(["Now", before.base, before.nationals,
      bpsText(before.shareBps), before.required, before.gap]);
  }
  if (scen !== null && !isNeeds(scen)) {
    const a = scen.after;
    rows.push(["After the change", a.base, a.nationals,
      bpsText(a.shareBps), a.required, a.gap]);
  }
  return { kind: "report", title: "Emiratisation: share and gap",
    subtitle: `Target ${settings.target}`,
    meta: [["Target source", settings.source],
      ["Counting rule", settings.rule], ["Regime", settings.regime],
      ["As at", dayText(asOf)]],
    sections: [
      { paragraphs: settings.sector === false ? [NOT_ADVICE,
        "Indicative figures from the stated rates, each with its source " +
        "and status. Not a notice."] : [NOT_ADVICE,
        "The target is a sector target, not a legal quota for this " +
        "company. No fine or contribution is computed for a company " +
        "under a sector target."] },
      ...extra,
      { heading: "Share against the target", table: { columns: ["View",
        "Counted", "Emirati nationals", "Share", "Posts required",
        "Gap in posts"], rows } },
      ...(scen !== null && !isNeeds(scen) && scen.warnings.length > 0
        ? [{ heading: "Warnings", paragraphs: scen.warnings }] : []),
      ...(isNeeds(opts) || opts.length === 0 ? [] : [{
        heading: "Options as proposals", table: { columns: ["Grade",
          "Emirati hires", "Monthly basic pay", "First year"],
        rows: opts.map((o): PdfCell[] => [`Grade ${String(o.grade)}`,
          o.posts, { fils: o.monthly }, { fils: o.firstYear }]) } }])] };
}

export function mergeDoc(d: Draft, out: MergeOut, seed: WfSeed,
  asOf: string, perPerson: boolean): PdfDoc {
  const people = new Map(seed.people.map((p) => [p.id, p]));
  const em = out.emirati;
  return { kind: "report", landscape: true,
    title: "Organisation merge draft", subtitle: d.name,
    meta: [["Draft", d.id], ["As at", dayText(asOf)],
      ["Marked redundant", out.redundant],
      ["Duplicate roles", out.duplicates.length],
      ["Reporting-line conflicts", out.conflicts.length]],
    sections: [
      { paragraphs: ["A draft: nothing here changes the live " +
        "organisation chart, any contract or any pay. " + NOT_ADVICE] },
      { heading: "Units", table: { columns: ["Unit", "People staying",
        "Marked redundant", "Monthly pay bill", "One-off cost"],
      rows: out.units.map((u): PdfCell[] => [u.name, u.headcount,
        u.redundant, { fils: u.monthlyBill }, { fils: u.oneOff }]),
      total: ["Total", out.units.reduce((s, u) => s + u.headcount, 0),
        out.redundant, { fils: out.monthlyAfter }, { fils: out.oneOff }] } },
      { heading: "Pay bill", kvs: [["Monthly before", { fils:
        out.monthlyBefore }], ["Monthly after", { fils: out.monthlyAfter }],
      ["One-off end-of-service and notice cost", { fils: out.oneOff }]] },
      ...(out.duplicates.length === 0 ? [] : [{ heading: "Duplicate roles",
        table: { columns: ["Role", "Grade", "In units"],
          rows: out.duplicates.map((x): PdfCell[] => [x.title, x.grade,
            x.units.map((u) => `${u.name} (${String(u.count)})`)
              .join(", ")]) } }]),
      ...(isNeeds(em) ? [] : [{ heading: "Emiratisation effect",
        paragraphs: [`Share ${bpsText(em.before.shareBps)} now, ${
          bpsText(em.after.shareBps)} after; gap in posts ${String(
          em.before.gap)} now, ${String(em.after.gap)} after.`,
        ...em.warnings] }]),
      ...(!perPerson ? [] : [{ heading: "Cost per redundancy",
        table: { columns: ["Person", "Notice days", "Gratuity",
          "Leave pay", "Pay in lieu", "Total"],
        rows: out.costs.map((c): PdfCell[] => {
          const p = people.get(c.personId)!;
          return [`${p.name} (${p.number})`, c.noticeDays ?? "",
            c.gratuity === null ? "" : { fils: c.gratuity },
            c.leavePay === null ? "" : { fils: c.leavePay },
            c.payInLieu === null ? "" : { fils: c.payInLieu },
            c.total === null ? "" : { fils: c.total }];
        }) } }])] };
}

export function equityDoc(rows: EquityRow[], analysed: number,
  asOf: string): PdfDoc {
  const cell = (r: EquityRow, n: number | null): string =>
    r.suppressed ? "Hidden" : n === null ? "" : gapText(n);
  return { kind: "report", landscape: true,
    title: "Pay equity: unexplained gaps", subtitle: "Aggregates only",
    meta: [["People analysed", analysed], ["As at", dayText(asOf)]],
    sections: [
      { paragraphs: [...METHOD, NATIONALITY_NOTE] },
      { heading: "Comparisons", table: { columns: ["Comparison", "Group",
        "Against", "Raw gap", "Unexplained gap", "Explained by tenure " +
        "and rating", "Monthly cost to close (proposal)", "Note"],
      rows: rows.map((r): PdfCell[] => [r.label, r.group, r.versus,
        cell(r, r.rawBps), cell(r, r.adjustedBps),
        cell(r, r.explainedBps),
        r.costMonthly === null ? (r.suppressed ? "Hidden" : "")
          : { fils: r.costMonthly },
        r.reason ?? (r.context ? "Context only" : r.highlight
          ? "Worth a look" : "")]) } }] };
}
