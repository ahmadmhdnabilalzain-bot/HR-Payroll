import { count, text, type ExplainStep, type Explanation }
  from "../components/explain/types";
import { PRODUCT_NAME } from "../brand";
import type { Lang } from "../i18n/types";
import type { Role } from "../demo/state";
import { SEED_BY, SEED_ON } from "./seed-const";
import { say, type WordKey } from "./words";

/**
 * Who may open what in Insights. Six capabilities; the General manager
 * always has all of them (read-only seats never import or report), HR
 * starts with all of them, the Manager seat with none, and the IT
 * manager and employees never have any. The General manager can change
 * the HR and Manager rows: every change is a step in an append-only
 * log, and the matrix is whatever replaying that log gives. Pure: no
 * clock, no screen.
 */
export const CAPS = ["website", "social", "spend", "import", "report",
  "alerts"] as const;
export type Cap = (typeof CAPS)[number];

/** The seats the General manager can change. */
export const SEATS = ["hr", "manager"] as const;
export type Seat = (typeof SEATS)[number];

/** Caps that only make sense with a dashboard to open. */
export const NEEDS_DATA: readonly Cap[] = ["spend", "import", "report",
  "alerts"];

export type Matrix = Record<Cap, boolean>;
export type SeatMatrix = Record<Seat, Matrix>;

export type SeatsDraft =
  | { kind: "set"; seat: Seat; cap: Cap; allowed: boolean }
  | { kind: "reset"; seat: Seat };
export type SeatsEvent = SeatsDraft & { seq: number; by: string;
  on: string };

export interface SeatsSlice { insSeats: SeatsEvent[]; insSeatsNext: number }
/** Two set-up steps by the demo setup (each seat reset to its defaults),
 * so the change log opens with a line and nobody gains access. */
export const SEATS_INITIAL: SeatsSlice = {
  insSeats: SEATS.map((seat, i): SeatsEvent => ({ kind: "reset", seat,
    seq: i + 1, by: SEED_BY, on: SEED_ON })),
  insSeatsNext: SEATS.length + 1 };

/** The part of the demo state these rules read. */
export interface SeatState { role: Role; readOnly: boolean;
  insSeats?: readonly SeatsEvent[] | undefined }

const all = (v: boolean): Matrix => ({ website: v, social: v, spend: v,
  import: v, report: v, alerts: v });

/** What a seat has before anyone changes anything. */
export const DEFAULT_MATRIX: Readonly<SeatMatrix> = Object.freeze({
  hr: Object.freeze(all(true)), manager: Object.freeze(all(false)) });

/** Roles that never have any capability, and why (word keys). */
export const FIXED: Readonly<Partial<Record<Role, WordKey>>> =
  { gm: "se.fix.gm", it: "se.fix.it", employee: "se.fix.employee" };

/** A matrix kept whole: with no dashboard open, nothing else is. */
function settle(m: Matrix): Matrix {
  if (m.website || m.social) return m;
  return { ...m, spend: false, import: false, report: false,
    alerts: false };
}

function apply(m: SeatMatrix, e: SeatsDraft): SeatMatrix {
  if (e.kind === "reset") {
    return { ...m, [e.seat]: { ...DEFAULT_MATRIX[e.seat] } };
  }
  if (!SEATS.includes(e.seat) || !CAPS.includes(e.cap)) return m;
  return { ...m, [e.seat]: settle({ ...m[e.seat],
    [e.cap]: e.allowed }) };
}

/** The matrix after the log, step by step in order. */
export function matrixOf(log: readonly SeatsEvent[] | undefined)
  : SeatMatrix {
  let m: SeatMatrix = { hr: { ...DEFAULT_MATRIX.hr },
    manager: { ...DEFAULT_MATRIX.manager } };
  for (const e of log ?? []) m = apply(m, e);
  return m;
}

/** May this seat open this? Works with a partial state (no log yet). */
export function can(s: SeatState, cap: Cap): boolean {
  if (s.readOnly && (cap === "import" || cap === "report")) return false;
  if (s.role === "gm") return true;
  if (s.role !== "hr" && s.role !== "manager") return false;
  const log = s.insSeats;
  if (log === undefined || log.length === 0) {
    return DEFAULT_MATRIX[s.role][cap];
  }
  return matrixOf(log)[s.role][cap];
}

/** Why a change is refused: a stable code, never a sentence. */
export type SeatWhy = "INS_SEAT_NOT_GM" | "INS_SEAT_BAD_SEAT" |
  "INS_SEAT_NEEDS_DATA" | "INS_SEAT_SPEND_NEEDS_DATA" |
  "INS_SEAT_NO_CHANGE";

/** `s` is the state the change is made from: its role is the actor. */
export function seatWhyNot(s: SeatState, e: SeatsDraft): SeatWhy | null {
  if (s.role !== "gm" || s.readOnly) return "INS_SEAT_NOT_GM";
  if (!SEATS.includes(e.seat)) return "INS_SEAT_BAD_SEAT";
  const now = matrixOf(s.insSeats)[e.seat];
  if (e.kind === "reset") {
    return CAPS.every((c) => now[c] === DEFAULT_MATRIX[e.seat][c])
      ? "INS_SEAT_NO_CHANGE" : null;
  }
  if (now[e.cap] === e.allowed) return "INS_SEAT_NO_CHANGE";
  if (e.allowed && NEEDS_DATA.includes(e.cap) &&
    !now.website && !now.social) {
    return e.cap === "spend" ? "INS_SEAT_SPEND_NEEDS_DATA"
      : "INS_SEAT_NEEDS_DATA";
  }
  return null;
}

export const SEATS_ACTIONS = ["insights-seats"] as const;
export type SeatsAction = { type: "insights-seats";
  event: SeatsDraft & { by: string; on: string } };

/** Adds one step; a refused step returns the state as it was. */
export function reduceSeats<S extends SeatsSlice & SeatState>(s: S,
  a: SeatsAction): S {
  if (seatWhyNot(s, a.event) !== null) return s;
  return { ...s, insSeats: [...s.insSeats,
    { ...a.event, seq: s.insSeatsNext }], insSeatsNext: s.insSeatsNext + 1 };
}

const n = (m: Matrix): number => CAPS.filter((c) => m[c]).length;

/** The matrix of a seat, whoever it is (fixed seats are all or none). */
export function matrixFor(role: Role, log: readonly SeatsEvent[] | undefined)
  : Matrix {
  if (role === "gm") return all(true);
  if (role === "hr" || role === "manager") return matrixOf(log)[role];
  return all(false);
}

/**
 * "Why can this seat open this?": the capabilities as the rules, and the
 * stored changes as steps that add up to how many it has now.
 */
export function explainSeat(role: Role, log: readonly SeatsEvent[]
  | undefined, lang: Lang): Explanation {
  const seat = say(lang, `se.role.${role}` as WordKey);
  const rule = (key: WordKey) => ({ text: say(lang, key),
    status: "convention" as const, statusLabel: null,
    citation: say(lang, "x.cite", { product: PRODUCT_NAME[lang] }) });
  const now = matrixFor(role, log);
  const total = n(now);
  const fixed = FIXED[role];
  const steps: ExplainStep[] = [];
  let prev = 0;
  if (role === "gm") {
    steps.push({ text: say(lang, "se.step.gm"), value: count(6, "6"),
      op: "add" });
  } else if (fixed !== undefined) {
    steps.push({ text: say(lang, "se.step.none"), value: count(0, "0"),
      op: "add" });
  } else {
    const me = role as Seat;
    const start = n(DEFAULT_MATRIX[me]);
    steps.push({ text: say(lang, me === "hr" ? "se.step.hr"
      : "se.step.manager"), value: count(start, String(start)),
    op: "add" });
    prev = start;
    let m: SeatMatrix = { hr: { ...DEFAULT_MATRIX.hr },
      manager: { ...DEFAULT_MATRIX.manager } };
    for (const e of log ?? []) {
      m = apply(m, e);
      if (e.seat !== me) continue;
      const next = n(m[me]);
      const text = e.kind === "reset" ? say(lang, "se.step.reset",
        { on: e.on }) : say(lang, e.allowed ? "se.step.allow"
        : "se.step.deny", { cap: say(lang, `se.cap.${e.cap}` as WordKey),
        on: e.on });
      steps.push({ text, value: count(Math.abs(next - prev),
        String(Math.abs(next - prev))),
      op: next < prev ? "less" : "add" });
      prev = next;
    }
  }
  steps.push({ text: say(lang, "se.step.total"),
    value: count(total, String(total)), op: "total" });
  return { id: `ins-seat-${role}`,
    title: say(lang, "se.why.title", { seat }), subject: seat,
    summary: fixed !== undefined ? say(lang, fixed)
      : say(lang, "se.why.summary", { seat, n: total }),
    result: { label: say(lang, "se.why.result"),
      value: count(total, say(lang, "se.of", { n: total })) },
    inputs: CAPS.map((c) => ({ label: say(lang, `se.cap.${c}` as WordKey),
      value: text(say(lang, now[c] ? "se.yes" : "se.no")),
      from: say(lang, "se.from") })),
    rules: [...(fixed !== undefined ? [rule(fixed)] : []),
      rule("se.rule.gm"), rule("se.rule.dep"), rule("se.rule.readonly")],
    steps,
    notComputed: [say(lang, "se.not.pay")],
    scope: say(lang, "se.scope") };
}
