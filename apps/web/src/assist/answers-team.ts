import { hrefOf } from "../demo/route";
import { requestRows, visibleIds } from "../demo/time-off";
import { rangeText } from "../people/words";
import { askContextOf } from "../reports/ask/useAsk";
import { interpret } from "../reports/ask/interpret";
import { SHOW, text, type Answer, type Ctx, type RecordRef }
  from "./answer-types";
import { papersOf } from "./answers-own";
import { say } from "./words";

const dayNum = (iso: string): number => {
  const [y = 0, m = 1, d = 1] = iso.split("-").map(Number);
  return Date.UTC(y, m - 1, d) / 864e5;
};

const nameOf = (c: Ctx, id: string): string => {
  const p = c.d.people.person(id);
  return p === null ? id : p.name[c.lang];
};

/** Booked leave in the seven days from the demo's today. */
export function onLeave(c: Ctx, where: "team" | "company", id: string)
  : Answer {
  const from = dayNum(c.d.people.asOf);
  const ids = visibleIds(c.d, c.s).filter((x) => x !== c.me);
  const rows = requestRows(c.d, c.s).filter((r) => r.state === "booked" &&
    ids.includes(r.employeeId) && dayNum(r.startDate) <= from + 6 &&
    dayNum(r.endDate) >= from);
  const w = say(c.lang, `where.${where}`);
  const records: RecordRef[] = rows.slice(0, SHOW).map((r) => ({
    label: nameOf(c, r.employeeId), href: hrefOf("time-off"),
    detail: rangeText(r.startDate, r.endDate, c.lang) }));
  return { ruleId: id, records, steps: [say(c.lang, "step.onLeave")],
    lines: [text(rows.length === 0 ? say(c.lang, "ans.onLeaveNone",
      { where: w }) : say(c.lang, "ans.onLeave", { where: w,
      count: rows.length }))] };
}

export function waitingForMe(c: Ctx): Answer {
  const rows = requestRows(c.d, c.s).filter((r) => r.state === "waiting" &&
    r.approverId === c.me);
  return { ruleId: "team.waiting-for-me", steps: [say(c.lang,
    "step.waiting")], lines: [text(rows.length === 0
    ? say(c.lang, "ans.waitingNone")
    : say(c.lang, "ans.waiting", { count: rows.length }))],
  records: rows.slice(0, SHOW).map((r) => ({ label: nameOf(c, r.employeeId),
    href: hrefOf("time-off"),
    detail: rangeText(r.startDate, r.endDate, c.lang) })) };
}

export function teamPapers(c: Ctx): Answer {
  const ids = visibleIds(c.d, c.s).filter((x) => x !== c.me);
  return papersOf(c, ids, 60, "team", "team.papers-expiring");
}

export function companyPapers(c: Ctx): Answer {
  return papersOf(c, null, 30, "company", "company.papers-expiring");
}

export function headcount(c: Ctx): Answer {
  return { ruleId: "company.headcount", steps: [say(c.lang,
    "step.headcount")], lines: [text(say(c.lang, "ans.headcount",
    { count: c.d.headline().activeToday }))],
  records: [{ label: say(c.lang, "rec.people"), href: hrefOf("people") }] };
}

export function netPay(c: Ctx): Answer {
  const h = c.d.headline();
  const month = h.runMonth;
  return { ruleId: "company.net-pay", steps: [say(c.lang, "step.pay",
    { month })], lines: [text(say(c.lang, "ans.pay", { month })),
    { kind: "money", label: say(c.lang, "ans.payLabel"),
      value: h.netTotalFils }],
  records: [{ label: say(c.lang, "rec.run"), href: hrefOf("pay-run") }] };
}

/** Arabic words the English report finder cannot read, mapped to it. */
const AR_QUERY: readonly (readonly [string, string])[] = [
  ["الفروقات", "variance"], ["العمل الاضافي", "overtime"],
  ["الميزانيه", "budget"], ["عدد الموظفين", "headcount"],
  ["الاتجاه", "trend"], ["التوقعات", "forecast"],
];

export function finderQuery(question: string, folded: string): string {
  const hit = AR_QUERY.find(([ar]) => folded.includes(ar));
  return hit === undefined ? question : hit[1];
}

export function reportFinder(c: Ctx, query: string): Answer {
  const a = interpret(query, askContextOf(c.d, c.s));
  const steps = [say(c.lang, "step.finder")];
  if (a.kind === "none") return { ruleId: "finder.report", steps,
    records: [], lines: [text(say(c.lang, "ans.finderNone"))] };
  const filter = a.filterText === "" ? "" : `, ${a.filterText}`;
  return { ruleId: "finder.report", steps,
    lines: [text(say(c.lang, "ans.finder", { report: a.target.label,
      filter }))],
    records: [{ label: a.target.label,
      href: hrefOf("reports", ...a.rest) }] };
}
