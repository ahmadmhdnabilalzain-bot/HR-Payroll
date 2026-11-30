// NEEDS NATIVE REVIEW: the Arabic text here is authored by Claude and
// checked by the advisor method, not native reviewed.
import type { DemoData } from "../demo/data/types";
import { hrefOf } from "../demo/route";
import type { DemoState } from "../demo/state";
import { meOf } from "../payrun/flow/view";
import { sessionNote, sessionTask } from "../home/inbox/session-rows";
import type { NoteRow, TaskRow } from "../kernel/define";
import { maySign, mayView, mayViewPayCost, seatOfState } from "./access";
import { missingCount } from "./missing";
import type { Budget, Reason } from "./model";

/**
 * What waits for a person, and the bell and To-do rows that follow.
 * One selector read by the navigation count, the To-do and the bell.
 * Nothing exists until someone sends something: the seeded budget is
 * signed off, so the untouched demo has no rows here. Titles and links
 * hold no amount.
 */
export interface Waiting { budgets: Budget[]; reasons: Reason[] }

const NONE: Waiting = { budgets: [], reasons: [] };

/** What this person is asked to sign off (never their own). */
export function waitingFor(s: DemoState, me: string): Waiting {
  if (!maySign(seatOfState(s))) return NONE;
  const p = s.budgets;
  return {
    budgets: p.budgets.filter((b) => b.state === "waiting" &&
      b.by !== me && b.submittedBy !== me),
    reasons: p.reasons.filter((r) => r.state === "waiting" && r.by !== me),
  };
}

export const waitingCount = (s: DemoState, me: string): number => {
  const x = waitingFor(s, me);
  return x.budgets.length + x.reasons.length;
};

/** The month the as-at date is in, "YYYY-MM". */
export const monthOf = (d: DemoData): string =>
  d.payCalendar().asOf.slice(0, 7);

/** Lines with no reason, once the report page has worked it out. */
export const missingNow = (d: DemoData, s: DemoState): number => {
  const seat = seatOfState(s);
  return mayView(seat) ? missingCount(s.budgets, monthOf(d),
    mayViewPayCost(seat)) : 0;
};

const PLAN = (id: string): string => hrefOf("budgets", "plan", id);
const APPROVAL = hrefOf("budgets", "approval");
const ACTUAL = hrefOf("budgets", "actual");

const label = (b: Budget): string => `${b.year}, version ${b.version}`;
const labelAr = (b: Budget): string => `${b.year}، النسخة ${b.version}`;

export function budgetsTasks(d: DemoData, s: DemoState): TaskRow[] {
  const me = meOf(d, s);
  const x = waitingFor(s, me);
  const today = d.payCalendar().asOf;
  const miss = missingNow(d, s);
  return [
    ...x.budgets.map((b) => sessionTask(me, `bud-task:${b.id}`,
      `Sign off a budget: ${label(b)}`, "A budget waits for a second person",
      b.on, PLAN(b.id), { title: `وقّع على ميزانية: ${labelAr(b)}`,
        text: "ميزانية بانتظار شخص ثانٍ" })),
    ...x.reasons.map((r) => sessionTask(me, `bud-rtask:${r.id}`,
      "Sign off a reason for a budget variance", r.cc, r.on, APPROVAL, {
        title: "وقّع على سبب لانحراف في الميزانية", text: r.cc })),
    ...(miss === 0 ? [] : [sessionTask(me, `bud-missing-task:${miss}`,
      "Give reasons for budget variances",
      `${miss} line${miss === 1 ? "" : "s"} without a reason`, today, ACTUAL,
      { title: "اذكر أسباب انحرافات الميزانية",
        text: `${miss} بند بلا سبب` })]),
  ];
}

const word = (v: boolean, yes: string, no: string): string => v ? yes : no;

export function budgetsNotes(d: DemoData, s: DemoState): NoteRow[] {
  const me = meOf(d, s);
  if (!mayView(seatOfState(s))) return [];
  const today = d.payCalendar().asOf;
  const x = waitingFor(s, me);
  const out: NoteRow[] = [];
  for (const b of x.budgets) {
    out.push(sessionNote(me, `bud-ask:${b.id}:${me}`, b.on,
      "A budget waits for your sign-off", `Budget ${label(b)}. Open it.`,
      PLAN(b.id), { title: "ميزانية بانتظار توقيعك",
        text: `ميزانية ${labelAr(b)}.` }));
  }
  for (const r of x.reasons) {
    out.push(sessionNote(me, `bud-rask:${r.id}:${me}`, r.on,
      "A budget variance reason waits for your sign-off", r.cc, APPROVAL,
      { title: "سبب انحراف في الميزانية بانتظار توقيعك", text: r.cc }));
  }
  const miss = missingNow(d, s);
  if (miss > 0) {
    out.push(sessionNote(me, `bud-missing:${miss}:${me}`, today,
      "Budget variances without a reason",
      `${miss} line${miss === 1 ? "" : "s"} over the threshold need a ` +
      "reason.", ACTUAL, { title: "انحرافات في الميزانية بلا سبب",
        text: `${miss} بند يتجاوز الحد ويحتاج سبباً.` }));
  }
  for (const b of s.budgets.budgets) {
    if (b.by !== me || b.decidedBy === null) continue;
    const ok = b.state === "signed-off";
    if (!ok && b.state !== "declined") continue;
    out.push(sessionNote(me, `bud-done:${b.id}:${me}:${ok ? "y" : "n"}`,
      today, word(ok, "Your budget was signed off", "Your budget was declined"),
      `Budget ${label(b)}.`, PLAN(b.id), { title: word(ok,
        "تم التوقيع على ميزانيتك", "تم رفض ميزانيتك"),
      text: `ميزانية ${labelAr(b)}.` }, "info"));
  }
  return out;
}
