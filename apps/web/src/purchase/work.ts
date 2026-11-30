// NEEDS NATIVE REVIEW: the Arabic rows come from words-rep.ts.
import type { DemoData } from "../demo/data/types";
import { hrefOf } from "../demo/route";
import type { DemoState } from "../demo/state";
import { sessionNote, sessionTask } from "../home/inbox/session-rows";
import type { NoteRow, TaskRow } from "../kernel/define";
import { meOf } from "../payrun/flow/view";
import { world } from "../payables/world";
import { mayBuy, mayMatch, mayView, seatOfState, signRole } from
  "./access";
import { receivedBy } from "./derive";
import type { Invoice, Order, PurchaseState, Requisition } from "./model";
import { lastStamp } from "./report-ctx";
import { SEED_REQS, SEEDED } from "./seed";
import { AR_REP, EN_REP } from "./words-rep";

/**
 * What waits for a person in Purchase, and the bell and To-do rows that
 * follow. One selector read by the nav count, the To-do and the bell,
 * so the three agree. Titles hold numbers and names only, never an
 * amount. "Today" is the demo clock's date as the slice stamps it.
 *
 * The seed (seed.ts) asks only a department head: REQ-0002 and PO-0003
 * wait for that step. Its entered bills
 * ask no one and its signed-off requisition tells no one, so every other
 * seat's count, To-do and bell are as empty as before the seed.
 *
 * A "department-head" step asks the head of the row's cost centre only
 * (`centreHeads`): for the seed's CC-130 (Operations) that is emp-016,
 * so the branch managers' seats (emp-003, emp-004) are not asked. The
 * demo has no stored "head" per cost centre; the head is worked out
 * from the roster as demo-data's `managerIdFor` does (the most senior
 * person still on the staff of the centre's department). Where that
 * names no one (an unknown centre, an empty department, or two people
 * level at the top) any department-head seat is asked, as before, so
 * the step is never left with nobody to sign it.
 */
export interface Waiting {
  reqs: Requisition[];
  orders: Order[];
  /** Orders in force with goods due today or overdue (buyers). */
  due: Order[];
  /** Bills entered and not yet handed to Payables (finance seats). */
  bills: Invoice[];
}

const NONE: Waiting = { reqs: [], orders: [], due: [], bills: [] };

type Signed = Pick<Requisition, "route" | "signs" | "by" | "submittedBy">;

/** Who heads a cost centre, or null when the demo's data does not say. */
export type HeadOf = (centre: string) => string | null;

/** No per-centre head known: any department-head seat is asked. */
const ANY_HEAD: HeadOf = () => null;

/** The head of each cost centre, from the demo's roster: the most
 * senior person still on the staff of the centre's department (the
 * rule demo-data's `managerIdFor` uses). Null for an unknown centre, an
 * empty department or a tie at the top grade. */
export function centreHeads(d: DemoData): HeadOf {
  const dept = new Map(d.team.costCentres().map((c) =>
    [c.code, c.departmentId]));
  const staff = d.people.people().filter((x) => x.leftOn === null);
  const memo = new Map<string, string | null>();
  return (centre) => {
    const hit = memo.get(centre);
    if (hit !== undefined) return hit;
    const id = dept.get(centre);
    const xs = id === undefined ? [] : staff.filter((x) =>
      x.departmentId === id).sort((a, b) => b.grade - a.grade);
    const head = xs.length === 0 || (xs.length > 1 &&
      xs[1]!.grade === xs[0]!.grade) ? null : xs[0]!.id;
    memo.set(centre, head);
    return head;
  };
}

/** The next step of a route nobody has signed yet, or null. */
export function nextStep(x: Signed): Signed["route"][number] | null {
  const done = x.signs.filter((g) => g.verdict === "sign-off").length;
  return x.route[done] ?? null;
}

const askedOf = (x: Signed & { state: string; costCentre: string },
  role: string | null, me: string, headOf: HeadOf): boolean =>
  role !== null && x.state === "waiting" && nextStep(x) === role &&
  x.by !== me && x.submittedBy !== me &&
  !x.signs.some((g) => g.by === me) &&
  (role !== "department-head" || (headOf(x.costCentre) ?? me) === me);

const stampOf = (s: DemoState): string =>
  (s.purchase as PurchaseState | undefined) === undefined ? ""
    : lastStamp(s.purchase);

/** Is every line of the order in? */
function allIn(p: PurchaseState, o: Order): boolean {
  const got = receivedBy(p, o.id);
  return o.lines.every((l) => (got[l.id] ?? 0) >= l.qtyMilli);
}

/** What this person is asked to do; `today` defaults to the demo date
 * the slice was last stamped with. `headOf` (centreHeads) narrows a
 * department-head step to the centre's head; without it any
 * department-head seat is asked. */
export function waitingFor(s: DemoState, me: string,
  today: string = stampOf(s), headOf: HeadOf = ANY_HEAD): Waiting {
  const seat = seatOfState(s);
  const p = s.purchase as PurchaseState | undefined;
  if (!mayView(seat) || p === undefined) return NONE;
  const role = signRole(seat);
  return {
    reqs: p.requisitions.filter((r) => askedOf(r, role, me, headOf)),
    orders: p.orders.filter((o) => askedOf(o, role, me, headOf)),
    due: !mayBuy(seat) || today === "" ? [] : p.orders.filter((o) =>
      (o.state === "signed-off" || o.state === "sent") &&
      o.terms.deliveryDate !== "" && o.terms.deliveryDate <= today &&
      !allIn(p, o)),
    // The seeded entered bills (PI-0002, PI-0003) ask no one: HR and the
    // General manager are not asked to match history, and the finance
    // seats cannot open Purchase until nav/seats.ts lists the purchase
    // grants for them (the merge note in the module's LEDGER entry).
    bills: mayMatch(seat) ? p.invoices.filter((i) =>
      i.state === "entered" && !SEEDED.has(i.id)) : [],
  };
}

export const waitingCount = (s: DemoState, me: string,
  today?: string, headOf?: HeadOf): number => {
  const x = waitingFor(s, me, today, headOf);
  return x.reqs.length + x.orders.length + x.due.length + x.bills.length;
};

type Key = keyof typeof EN_REP;
type Vars = Readonly<Record<string, string | number>>;
const fill = (t: string, v: Vars): string => t.replace(/\{(\w+)\}/g,
  (m, k: string) => v[k] === undefined ? m : String(v[k]));
const both = (title: Key, text: Key, v: Vars) => ({
  en: [fill(EN_REP[title], v), fill(EN_REP[text], v)] as const,
  ar: { title: fill(AR_REP[title], v), text: fill(AR_REP[text], v) } });

const go = (...rest: string[]): string => hrefOf("purchase", ...rest);

function names(s: DemoState): (id: string) => string {
  const w = world(s.payables);
  return (id) => w.suppliers.find((x) => x.id === id)?.name ?? "";
}

export function purchaseTasks(d: DemoData, s: DemoState): TaskRow[] {
  const me = meOf(d, s);
  const x = waitingFor(s, me, stampOf(s), centreHeads(d));
  const name = names(s);
  const task = (id: string, t: ReturnType<typeof both>, on: string,
    href: string): TaskRow => sessionTask(me, id, t.en[0], t.en[1], on,
    href, t.ar);
  return [
    ...x.reqs.map((r) => task(`pur-req-task:${r.id}`, both(
      "work.reqTask", "work.reqTaskText", { number: r.number,
        title: r.title }), r.on, go("requisitions", r.id))),
    ...x.orders.map((o) => task(`pur-po-task:${o.id}`, both(
      "work.poTask", "work.poTaskText", { number: o.number,
        supplier: name(o.supplierId) }), o.on, go("orders", o.id))),
    ...x.due.map((o) => task(`pur-due-task:${o.id}`, both(
      "work.dueTask", "work.dueTaskText", { number: o.number,
        supplier: name(o.supplierId) }), o.terms.deliveryDate,
    go("receipts", "new", o.id))),
    ...x.bills.map((i) => task(`pur-inv-task:${i.id}`, both(
      "work.billTask", "work.billTaskText", { number: i.number,
        ref: i.supplierRef }), i.on, go("bills", i.id))),
  ];
}

/** A seeded requisition still as seeded: old news, nothing to tell. */
const asSeeded = (r: Requisition): boolean =>
  SEED_REQS.some((x) => x.id === r.id && x.state === r.state);

export function purchaseNotes(d: DemoData, s: DemoState): NoteRow[] {
  const me = meOf(d, s);
  if (!mayView(seatOfState(s)) || stampOf(s) === "") return [];
  const x = waitingFor(s, me, stampOf(s), centreHeads(d));
  const name = names(s);
  const today = stampOf(s);
  const out: NoteRow[] = [];
  const note = (id: string, on: string, t: ReturnType<typeof both>,
    href: string, info = false): void => {
    out.push(sessionNote(me, id, on, t.en[0], t.en[1], href, t.ar,
      info ? "info" : "action"));
  };
  for (const r of x.reqs) {
    note(`pur-req-ask:${r.id}:${me}`, r.on, both("work.reqAsk",
      "work.reqAskText", { number: r.number, title: r.title }),
    go("requisitions", r.id));
  }
  for (const o of x.orders) {
    note(`pur-po-ask:${o.id}:${me}`, o.on, both("work.poAsk",
      "work.poAskText", { number: o.number, supplier: name(o.supplierId) }),
    go("orders", o.id));
  }
  for (const o of x.due) {
    note(`pur-due-ask:${o.id}:${me}`, o.terms.deliveryDate, both(
      "work.dueAsk", "work.dueAskText", { number: o.number,
        supplier: name(o.supplierId) }), go("orders", o.id));
  }
  for (const r of s.purchase.requisitions) {
    if (r.by !== me || asSeeded(r)) continue;
    if (r.state !== "signed-off" && r.state !== "declined") continue;
    const ok = r.state === "signed-off";
    note(`pur-req-done:${r.id}:${me}:${ok ? "y" : "n"}`, today,
      both(ok ? "work.reqOk" : "work.reqNo", "work.reqDoneText",
        { number: r.number, title: r.title }), go("requisitions", r.id),
      true);
  }
  for (const o of s.purchase.orders) {
    if (o.by !== me || o.signs.length === 0) continue;
    const no = o.state === "draft" &&
      o.signs.some((g) => g.verdict === "decline");
    if (o.state !== "signed-off" && !no) continue;
    const ok = o.state === "signed-off";
    note(`pur-po-done:${o.id}:${me}:${ok ? "y" : "n"}`, today,
      both(ok ? "work.poOk" : "work.poNo", "work.poDoneText",
        { number: o.number, supplier: name(o.supplierId) }),
      go("orders", o.id), true);
  }
  return out;
}
