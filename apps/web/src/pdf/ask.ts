import type { AskRow } from "../asks/model";
import type { DemoData } from "../demo/data/types";
import type { Role } from "../demo/state";
import { formatDate } from "../i18n/format";
import type { PdfCell, PdfDoc, PdfSection } from "./types";

const VERB: Record<string, string> = { signed: "Signed off",
  returned: "Returned with a comment", declined: "Declined",
  resent: "Sent again", withdrawn: "Withdrawn" };

/**
 * One request as a record sheet: where it stands, what it is about,
 * who signs and what has happened so far. The answer to "where is my
 * request" on paper. Amounts on a claim follow the viewer's rule (IT
 * sees none; hidden amounts are masked inside the file).
 */
export function askRecordPdf(data: DemoData, role: Role, a: AskRow)
  : PdfDoc {
  const day = (iso: string): string => formatDate(iso, "en");
  const who = data.people.person(a.employeeId);
  const pr = a.progress;
  const facts: PdfSection = { kvs: [
    ["Request", a.name],
    ["For", `${who?.name.en ?? a.employeeId}, ${who?.role.en ?? ""}`],
    ["Sent", day(a.sentOn)],
    ["Where it stands", a.stepText === "" ? a.statusText
      : `${a.stepText}. ${a.statusText}`],
    ["Expected", `about ${a.workingDays} working ${a.workingDays === 1
      ? "day" : "days"}`],
    ...(a.claim === undefined ? [] : [
      ["What it is for", a.claim.kind] as [string, string],
      ["Date", day(a.claim.date)] as [string, string],
      ["Amount", role === "it" ? "Not shown to you"
        : { fils: a.claim.amount }] as [string, PdfCell],
    ]),
  ] };
  return {
    kind: "statement",
    title: `Request record: ${a.name}`,
    reference: a.reference,
    sections: [
      facts,
      { heading: "Who signs", table: { columns: ["Step", "Who", "As",
        "Outcome"], rows: a.chain.map((c) => {
        const m = pr.signed.find((x) => x.order === c.order);
        return [c.order, c.name, c.roleText, m !== undefined
          ? `Signed off, ${day(m.on)}` : pr.current?.order === c.order
            ? "Waiting now" : "Next"];
      }) } },
      { heading: "History", table: { columns: ["What happened", "When"],
        rows: [[`Sent by ${data.people.person(a.by)?.name.en ?? a.by}`,
          day(a.sentOn)], ...pr.marks.map((m) => [`${VERB[m.verdict] ??
          m.verdict} by ${m.name}${m.order > 0 ? `, step ${m.order}` : ""}${
          m.comment === null ? "" : `: ${m.comment}`}`, day(m.on)])] } },
    ],
  };
}
