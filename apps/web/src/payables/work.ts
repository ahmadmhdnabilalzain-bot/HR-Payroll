// NEEDS NATIVE REVIEW: the Arabic text here is authored by Claude and
// checked by the advisor method, not native reviewed.
import type { DemoData } from "../demo/data/types";
import { hrefOf } from "../demo/route";
import type { DemoState } from "../demo/state";
import { personFor } from "../demo/time-off";
import { sessionNote, sessionTask } from "../home/inbox/session-rows";
import type { NoteRow, TaskRow } from "../kernel/define";
import { maySign, mayView, seatOfState } from "./access";
import type { BankChange, Batch, Bill } from "./model";
import { supplierOf, world } from "./world";

/**
 * What waits for a person, and the bell and To-do rows that follow.
 * One selector read by the navigation count, the To-do and the bell, so
 * the three agree. Nothing exists until someone sends something: the
 * seeded rows are all settled, so the untouched demo has no rows here.
 * Titles and links hold no amount, no IBAN and no TRN.
 */
export interface Waiting {
  bills: Bill[];
  changes: BankChange[];
  batches: Batch[];
}

const NONE: Waiting = { bills: [], changes: [], batches: [] };

/** What this person is asked to sign off (never their own). */
export function waitingFor(s: DemoState, me: string): Waiting {
  const seat = seatOfState(s);
  if (!maySign(seat)) return NONE;
  // Only what was made in the demo: the seeded rows are settled, and a
  // seat must never be told about a decision it did not make or wait for.
  const p = s.payables;
  return {
    bills: p.bills.filter((b) => b.state === "waiting" && b.by !== me &&
      b.submittedBy !== me),
    changes: p.changes.filter((c) => c.state === "waiting" && c.by !== me),
    batches: p.batches.filter((b) => b.state === "waiting" && b.by !== me),
  };
}

export const waitingCount = (s: DemoState, me: string): number => {
  const x = waitingFor(s, me);
  return x.bills.length + x.changes.length + x.batches.length;
};

const BILLS = (id?: string): string => hrefOf("payables", "bills",
  ...(id === undefined ? [] : [id]));
const BATCH = (id: string): string => hrefOf("payables", "payments", id);
const SUPPLIER = (id: string): string => hrefOf("payables", "suppliers", id);

export function payablesTasks(d: DemoData, s: DemoState): TaskRow[] {
  const me = personFor(d, s.role);
  const w = world(s.payables);
  const x = waitingFor(s, me);
  const name = (supplierId: string): string =>
    supplierOf(w, supplierId)?.name ?? "";
  return [
    ...x.bills.map((b) => sessionTask(me, `pay-bill-task:${b.id}`,
      `Sign off a supplier bill: ${name(b.supplierId)}`,
      `Bill ${b.number}`, b.on, BILLS(b.id), {
        title: `وقّع على فاتورة مورّد: ${name(b.supplierId)}`,
        text: `الفاتورة ${b.number}` })),
    ...x.changes.map((c) => sessionTask(me, `pay-acct-task:${c.id}`,
      `Sign off a supplier payment account: ${name(c.supplierId)}`,
      "A change of the account a supplier is paid into", c.on,
      SUPPLIER(c.supplierId), {
        title: `وقّع على بيانات حساب مورّد: ${name(c.supplierId)}`,
        text: "تغيير الحساب الذي يُدفع إليه المورّد" })),
    ...x.batches.map((b) => sessionTask(me, `pay-batch-task:${b.id}`,
      `Sign off a supplier payment batch: ${b.ref}`,
      `${b.billIds.length} bill${b.billIds.length === 1 ? "" : "s"}`,
      b.on, BATCH(b.id), {
        title: `وقّع على دفعة مدفوعات الموردين: ${b.ref}`,
        text: `${b.billIds.length} فاتورة` })),
  ];
}

const word = (v: boolean, yes: string, no: string): string => v ? yes : no;

export function payablesNotes(d: DemoData, s: DemoState): NoteRow[] {
  const me = personFor(d, s.role);
  if (!mayView(seatOfState(s))) return [];
  const w = world(s.payables);
  const today = d.people.asOf;
  const x = waitingFor(s, me);
  const name = (supplierId: string): string =>
    supplierOf(w, supplierId)?.name ?? "";
  const out: NoteRow[] = [];
  for (const b of x.bills) {
    out.push(sessionNote(me, `pay-bill-ask:${b.id}:${me}`, b.on,
      "A supplier bill waits for your sign-off",
      `${name(b.supplierId)}, bill ${b.number}. Open Supplier bills.`,
      BILLS(b.id), { title: "فاتورة مورّد بانتظار توقيعك",
        text: `${name(b.supplierId)}، الفاتورة ${b.number}.` }));
  }
  for (const c of x.changes) {
    out.push(sessionNote(me, `pay-acct-ask:${c.id}:${me}`, c.on,
      "A supplier payment account waits for your sign-off",
      `${name(c.supplierId)}. No payment uses it until you decide.`,
      SUPPLIER(c.supplierId), { title: "بيانات حساب مورّد بانتظار توقيعك",
        text: `${name(c.supplierId)}. لا دفعة تستخدمه قبل قرارك.` }));
  }
  for (const b of x.batches) {
    out.push(sessionNote(me, `pay-batch-ask:${b.id}:${me}`, b.on,
      "A supplier payment batch waits for your sign-off",
      `${b.ref}, ${b.billIds.length} bill${b.billIds.length === 1 ? ""
        : "s"}. Nothing is paid until it is signed off and marked paid.`,
      BATCH(b.id), { title: "دفعة مدفوعات موردين بانتظار توقيعك",
        text: `${b.ref}، ${b.billIds.length} فاتورة.` }));
  }
  const mineBills = world(s.payables).bills.filter((b) =>
    s.payables.bills.some((x) => x.id === b.id));
  for (const b of mineBills) {
    if (b.by !== me || b.decidedBy === null) continue;
    const ok = b.state === "booked" || b.state === "paid";
    if (!ok && b.state !== "declined") continue;
    out.push(sessionNote(me, `pay-bill-done:${b.id}:${me}:${ok ? "y" : "n"}`,
      today, word(ok, "Your supplier bill was signed off and booked",
        "Your supplier bill was declined"),
      `${name(b.supplierId)}, bill ${b.number}.`, BILLS(b.id), {
        title: word(ok, "تم التوقيع على فاتورة المورّد وتسجيلها",
          "تم رفض فاتورة المورّد"),
        text: `${name(b.supplierId)}، الفاتورة ${b.number}.` }, "info"));
  }
  for (const c of s.payables.changes) {
    if (c.by !== me || c.decidedBy === null || c.state === "waiting") continue;
    const ok = c.state === "signed-off";
    out.push(sessionNote(me, `pay-acct-done:${c.id}:${me}:${ok ? "y" : "n"}`,
      today, word(ok, "A supplier payment account was signed off",
        "A supplier payment account was declined"), name(c.supplierId),
      SUPPLIER(c.supplierId), { title: word(ok,
        "تم التوقيع على بيانات حساب المورّد", "تم رفض بيانات حساب المورّد"),
      text: name(c.supplierId) }, "info"));
  }
  for (const b of s.payables.batches) {
    if (b.by !== me || b.decidedBy === null) continue;
    const key = `pay-batch-done:${b.id}:${me}:${b.state}`;
    const t = b.state === "paid" ? ["Your payment batch was marked as paid",
      "تم تسجيل دفعتك كمدفوعة"] : b.state === "signed-off"
      ? ["Your payment batch was signed off: mark it as paid when paid",
        "تم التوقيع على دفعتك: سجّلها كمدفوعة عند الدفع"]
      : b.state === "declined" ? ["Your payment batch was declined",
        "تم رفض دفعتك"] : null;
    if (t === null) continue;
    out.push(sessionNote(me, key, today, t[0]!, `${b.ref}.`, BATCH(b.id),
      { title: t[1]!, text: `${b.ref}.` }, "info"));
  }
  return out;
}
