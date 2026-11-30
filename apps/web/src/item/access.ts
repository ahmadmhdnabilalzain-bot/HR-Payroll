import { canSee, canSeePay, personFor } from "../demo/time-off";
import { seatOfSession } from "../payrun/flow/model";
import type { Ctx, ItemModel } from "./types";

/** What an IT person may open: work they were given, notices and the
 * requests and decisions they take part in. Never pay, never papers. */
const IT_TYPES: readonly string[] = ["task", "notification", "request",
  "decision", "okr"];

/**
 * May the viewer open this item? A hand-typed link must obey the same
 * rules as the lists: HR and the General manager see everything, IT
 * sees no pay and no papers, a manager sees their team, and an
 * employee sees what is theirs.
 */
export function mayView(c: Ctx, m: ItemModel): boolean {
  const { d, s } = c;
  // A key result's resolver already applied the OKR visibility rule.
  if (m.type === "okr") return true;
  // A governance resolver applies the seat rule itself (a subject of a
  // check must not open it, so `involves` cannot decide here).
  if (m.type === "gov") return true;
  // The pay chain's pages are for the seats on the chain: HR, the
  // General manager and the Finance seat; never IT, never the board.
  if (m.type === "run-step" || m.type === "other-payment") {
    return !s.readOnly && (s.role === "hr" || s.role === "gm" ||
      seatOfSession(s) === "finance");
  }
  const me = personFor(d, s.role);
  const mine = m.involves.includes(me) || m.ownerId === me;
  switch (s.role) {
    case "hr":
    case "gm": return true;
    case "it": return !m.pay && IT_TYPES.includes(m.type) && mine;
    case "manager": {
      if (mine) return true;
      return !m.pay && m.personId !== null && canSee(d, s, m.personId);
    }
    case "employee": {
      if (mine) return !m.pay || canSeePay(d, s, me);
      return m.personId === me && (!m.pay || canSeePay(d, s, me));
    }
  }
}
