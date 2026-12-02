import { createT } from "../i18n/t";
import { docLinkOf, feedOf } from "../docs/catalogue";
import { hrefOf } from "../demo/route";
import { annualNow } from "../demo/time-off";
import { formatMonth } from "../i18n/format";
import { dayText, dayCountVars } from "../people/words";
import { myRequestItems } from "../me/requests-model";
import { SHOW, text, type Answer, type Ctx, type RecordRef }
  from "./answer-types";
import { say } from "./words";

export function leaveBalance(c: Ctx): Answer {
  const b = annualNow(c.d, c.s, c.me);
  const records: RecordRef[] = [{ label: say(c.lang, "rec.leave"),
    href: hrefOf("me", "leave") }];
  const steps = [say(c.lang, "step.leave")];
  if (b === null) return { ruleId: "own.leave-balance", records, steps,
    lines: [text(say(c.lang, "ans.leaveNone"))] };
  const left = createT(c.lang)("timeoff.annualLeft",
    dayCountVars(b.availableDays, c.lang));
  return { ruleId: "own.leave-balance", records, steps,
    lines: [text(say(c.lang, "ans.leave", { left }))] };
}

export function payslipMonths(c: Ctx): Answer {
  const now = c.d.people.payslip(c.me);
  const past = c.d.home.payslips(c.me).map((x) => x.month).reverse();
  const months = [...(now === null ? [] : [now.month]), ...past];
  const records: RecordRef[] = months.slice(0, SHOW).map((m) => ({
    label: formatMonth(m, c.lang),
    href: m === now?.month ? hrefOf("people", c.me, "payslip")
      : hrefOf("people", c.me, "payslip", m),
    detail: say(c.lang, m === now?.month ? "rec.slipNow" : "rec.slipPaid"),
  }));
  const first = months[0];
  return { ruleId: "own.payslip-months", records,
    steps: [say(c.lang, "step.slips")],
    lines: [text(first === undefined ? say(c.lang, "ans.slipsNone")
      : say(c.lang, "ans.slips", { count: months.length,
        month: formatMonth(first, c.lang) }))] };
}

export function payslipNet(c: Ctx): Answer {
  const last = c.d.home.payslips(c.me).at(-1);
  if (last === undefined) return { ruleId: "own.payslip-net",
    records: [], steps: [], lines: [text(say(c.lang, "ans.netNone"))] };
  const month = formatMonth(last.month, c.lang);
  return { ruleId: "own.payslip-net", steps: [say(c.lang, "step.net",
    { month })], lines: [text(say(c.lang, "ans.net", { month })),
    { kind: "money", label: say(c.lang, "ans.netLabel"),
      value: last.netFils }],
  records: [{ label: month, href: hrefOf("people", c.me, "payslip",
    last.month), detail: say(c.lang, "rec.slipPaid") }] };
}

/** Papers of the given people that end within `days`, soonest first. */
export function papersOf(c: Ctx, ids: readonly string[] | null,
  days: number, where: "own" | "team" | "company", id: string): Answer {
  const rows = feedOf(c.d).filter((r) => r.kind !== "regulated-role" &&
    r.daysLeft <= days && (ids === null || (r.employeeId !== null &&
    ids.includes(r.employeeId))));
  const vars = { where: say(c.lang, `where.${where}`), days,
    count: rows.length };
  const records: RecordRef[] = rows.slice(0, SHOW).map((r) => ({
    label: where === "own" ? r.display.kind : `${r.holderName}, ` +
      r.display.kind,
    href: docLinkOf(c.d, r.id) ?? hrefOf("me", "documents"),
    detail: r.daysLeft < 0 ? say(c.lang, "paper.over",
      { date: dayText(r.expiresOn, c.lang) }) : say(c.lang, "paper.line",
      { date: dayText(r.expiresOn, c.lang), left: r.daysLeft }) }));
  return { ruleId: id, records, steps: [say(c.lang, "step.papers",
    { days })], lines: [text(say(c.lang, rows.length === 0
    ? "ans.papersNone" : "ans.papers", vars))] };
}

export function requestsOpen(c: Ctx): Answer {
  const open = myRequestItems(c.d, c.s, c.me, createT(c.lang))
    .filter((x) => x.open);
  return { ruleId: "own.requests-open", steps: [say(c.lang,
    "step.requests")], lines: [text(open.length === 0
    ? say(c.lang, "ans.requestsNone")
    : say(c.lang, "ans.requests", { count: open.length }))],
  records: open.slice(0, SHOW).map((x) => ({ label: x.title,
    href: x.href ?? hrefOf("me", "requests"),
    detail: `${x.kind}: ${x.word}` })) };
}

export function expenseClaims(c: Ctx): Answer {
  const all = myRequestItems(c.d, c.s, c.me, createT(c.lang)).filter((x) =>
    x.kind === "Expense claim");
  const open = all.filter((x) => x.open).length;
  return { ruleId: "own.expense-claims", steps: [say(c.lang,
    "step.claims")], lines: [text(all.length === 0
    ? say(c.lang, "ans.claimsNone")
    : say(c.lang, "ans.claims", { count: all.length, open }))],
  records: all.slice(0, SHOW).map((x) => ({ label: x.title,
    href: x.href ?? hrefOf("me", "expenses"), detail: x.word })) };
}
