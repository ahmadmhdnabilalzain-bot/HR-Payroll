/**
 * Data residency (SEC-019): where the company says its data is kept.
 * A record of what the company typed. It moves nothing and says
 * nothing about any provider or place; the note is never checked as
 * a place.
 */
export const RESIDENCY_VALUES = ["not-stated", "uae-hosting",
  "client-server"] as const;
export type ResidencyValue = (typeof RESIDENCY_VALUES)[number];

export const isResidencyValue = (v: unknown): v is ResidencyValue =>
  typeof v === "string" &&
  (RESIDENCY_VALUES as readonly string[]).includes(v);

export type ResidencyKind = "set" | "proposed" | "booked" | "declined"
  | "withdrawn";

/** One line of the append-only history. */
export interface ResidencyEntry {
  seq: number;
  kind: ResidencyKind;
  value: ResidencyValue;
  note: string;
  by: string;
  on: string;
  /** A decline's reason (decline-reason.ts); absent on other lines. */
  reason?: string;
}

export interface Proposal {
  value: ResidencyValue;
  note: string;
  by: string;
  on: string;
}

export interface Residency {
  value: ResidencyValue;
  note: string;
  setBy: string | null;
  setOn: string | null;
  /** True once any value has been recorded (then HR proposes). */
  everSet: boolean;
  pending: Proposal | null;
  history: ResidencyEntry[];
  seq: number;
}

export interface ResidencySlice { residency: Residency }

export const RESIDENCY_INITIAL: ResidencySlice = { residency: {
  value: "not-stated", note: "", setBy: null, setOn: null, everSet: false,
  pending: null, history: [], seq: 1 } };

export const NOTE_MAX = 300;
