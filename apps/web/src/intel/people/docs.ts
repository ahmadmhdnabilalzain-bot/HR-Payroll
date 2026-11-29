import {
  REGULATED_INTERVIEW,
  type Decision,
  type Emissions,
  type HeadCounts,
  type Parity,
  type TypeAggregate,
} from "./data";
import type { PdfDoc } from "../../pdf/types";
import type { ExitView } from "./exitView";
import type { Case } from "./whistle";

/**
 * The files of the people and culture modules, as data: one PdfDoc
 * feeds the PDF, the CSV and the Excel file, so the files and the
 * screen agree. None of them carries a name or an address where the
 * module says there is none (the concern summary has no identity).
 */

const DAY = (iso: string): string => iso;

/** The documented exit interview, for the Central Bank on request. */
export function exitInterviewDoc(v: ExitView): PdfDoc {
  const r = v.record.interview;
  return { kind: "report", title: "Documented exit interview",
    subtitle: `${v.name}, ${v.title}`,
    meta: [["Held on", r === null ? "Not held" : DAY(r.heldOn)],
      ["Held by", r === null ? "" : r.heldBy],
      ["Ending", v.record.endKind === "resignation" ? "Resignation"
        : "Termination"],
      ["Last working day", v.record.lastDay ?? "Not set"]],
    sections: [{ heading: "Answers", table: { columns: ["Question",
      "Answer"], rows: REGULATED_INTERVIEW.map((q) => [q.label,
      r?.answers[q.id] ?? ""]) } },
    { paragraphs: ["Kept by the company and available to the Central " +
      "Bank on request, as we read Art 10.5 of the Fit and Proper " +
      "Regulation."] }] };
}

/** One concern: category, dates and the thread. No identity fields. */
export function concernDoc(c: Case): PdfDoc {
  return { kind: "report", title: "Concern summary",
    subtitle: `Case ${c.id}`,
    meta: [["Category", c.category], ["Opened", c.createdOn],
      ["Status", c.status], ["With", c.level === "reviewer" ? "Reviewer"
        : c.level === "gm" ? "General manager" : "Chairman"]],
    sections: [{ heading: "Thread", table: { columns: ["Date", "From",
      "Message"], rows: c.thread.map((m) => [m.on, m.from === "reporter"
      ? "Reporter" : m.from, m.text]) } },
    { paragraphs: ["This summary holds no name, address or device of the " +
      "reporter. Demo: anonymity is not implemented in this build."] }] };
}

const ROLE_WORD: Record<string, string> = { hire: "Hire",
  promotion: "Promotion", budget: "Budget" };

/** The decision log, by decision type (no person columns). */
export function decisionsDoc(ds: readonly Decision[],
  agg: readonly TypeAggregate[], asOf: string): PdfDoc {
  return { kind: "report", landscape: true,
    title: "Decision post-mortem log", subtitle: `As at ${asOf}`,
    sections: [{ heading: "By decision type", table: { columns: ["Type",
      "Decisions", "Reviewed", "Met", "Partly met", "Not met",
      "Review overdue"], rows: agg.map((a) => [ROLE_WORD[a.type] ?? a.type,
      a.total, a.reviewed, a.met, a.partly, a.notMet, a.overdue]) } },
    { heading: "Decisions", table: { columns: ["Type", "Decision",
      "Expected", "Review on", "Result", "Learned"], rows: ds.map((d) =>
      [ROLE_WORD[d.type] ?? d.type, d.title, d.expected, d.reviewOn,
        d.result ?? "Not reviewed", d.learned]) } }] };
}

/** The ESG workforce report: the method is part of the file. */
export function esgDoc(p: Parity, c: HeadCounts, e: Emissions,
  asOf: string, min: number): PdfDoc {
  return { kind: "report", title: "Workforce report for ESG reporting",
    subtitle: `As at ${asOf}`,
    meta: [["Smallest group shown", min],
      ["Status", "Prepared by the company; not reviewed by an assurer"]],
    sections: [
      { heading: "Gender pay parity by grade band", table: {
        columns: ["Grade band", "Women's average basic pay as % of men's"],
        rows: p.bands.map((b) => [b.label, b.hidden ? `Not shown: ` +
          `${b.why ?? ""}` : `${b.ratioPct ?? ""}%`]),
        total: ["Company, bands shown", p.companyPct === null ? "Not shown"
          : `${p.companyPct}%`] } },
      { paragraphs: [p.basis] },
      { heading: "Headcount", table: { columns: ["Measure", "Value"],
        rows: [["People", c.total], ["Women", c.women], ["Men", c.men],
          ["UAE nationals", c.uaeNationals],
          ["Nationalities", c.nationalities],
          ["UAE nationals share", c.uaeShare === null ? "Not shown"
            : `${c.uaeShare}%`]] } },
      { heading: "Commuting estimate", paragraphs: e.computed ? [
        `About ${e.tonnes} tonnes CO2e a year for ${e.people} people ` +
        `(${e.skipped} without a declared area or distance).`,
        ...e.method] : [`Not computed: ${e.reason ?? ""}`, ...e.method] },
      ...(e.computed ? [{ heading: "Inputs and sources", table: {
        columns: ["Home area", "km one way", "Source"],
        rows: e.inputs.map((x) => [x.area, x.km, x.source]) } },
      { paragraphs: [`Factor: ${e.factor?.kgPerKm ?? ""} kg CO2e per km ` +
        `(${e.factor?.mode ?? ""}). Source: ${e.factor?.source ?? ""}`] }]
        : [])] };
}

export interface LogRow { at: string; doc: string; link: string;
  outcome: string }

/** Who opened what in the data room. */
export function roomLogDoc(rows: readonly LogRow[], asOf: string): PdfDoc {
  return { kind: "report", title: "Data room access log",
    subtitle: `As at ${asOf}`,
    sections: [{ table: { columns: ["When", "Document", "Link", "Outcome"],
      rows: rows.map((r) => [r.at, r.doc, r.link, r.outcome]) } }] };
}
