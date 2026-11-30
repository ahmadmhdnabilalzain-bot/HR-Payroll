import type { Role } from "../demo/state";

/** STUB: the seats agent replaces the rule (keeps these exports). */
export const CAPS = ["website", "social", "spend", "import", "report",
  "alerts"] as const;
export type Cap = (typeof CAPS)[number];
export function can(s: { role: Role; readOnly: boolean }, cap: Cap)
  : boolean {
  if (s.role === "gm") return true;
  if (s.role !== "hr") return false;
  return cap === "import" || cap === "report" ? !s.readOnly : true;
}

/** STUB slice (the seats agent replaces it, keeping the names). */
export interface SeatsSlice { insSeats: unknown[]; insSeatsNext: number }
export const SEATS_INITIAL: SeatsSlice = { insSeats: [], insSeatsNext: 1 };
export type SeatsAction = { type: "insights-seats"; event: {
  kind: string; by: string; on: string } };
export const SEATS_ACTIONS = ["insights-seats"] as const;
export function reduceSeats<S extends SeatsSlice>(s: S, _a: SeatsAction)
  : S {
  return s;
}
