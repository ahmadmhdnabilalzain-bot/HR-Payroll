import type { PunchDirection } from "../devices/types";

/**
 * Live reader sync: one connector interface every reader family
 * implements, pulling raw punches since a cursor. Pure data. The only
 * connector in this package is the Demo reader (fictional); no real
 * product is named and no compatibility is claimed.
 */

/** One punch as a reader sends it, before any check. */
export interface RawReaderPunch {
  /** The device's code in the registry ("DEMO-RD-01"). */
  deviceCode: string;
  /** The person's code on the reader (badge or enrolment number). */
  personCode: string;
  /** The reader's local wall time, `YYYY-MM-DDTHH:MM:SS` (Dubai). */
  at: string;
  direction: PunchDirection | null;
}

/** Why a pull failed as a whole: a stable code, never prose. */
export type ReaderFailure = "offline" | "timeout" | "refused";
export const READER_FAILURES: readonly ReaderFailure[] = ["offline",
  "timeout", "refused"];

export interface PullRequest {
  deviceCode: string;
  /** The cursor: local time of the last sync, or null on the first. */
  since: string | null;
  /** Local time the pull runs to (the clock is passed in). */
  until: string;
  /** 1 for a first try, 2 and on for a retry of the same span. */
  attempt: number;
}

export type PullResult =
  | { ok: true; punches: RawReaderPunch[] }
  | { ok: false; failure: ReaderFailure };

/** One reader family's live connection. */
export interface ReaderConnector {
  id: string;
  /** The connector's name on screen ("Demo reader"). */
  name: string;
  /** True for a demo connector (labelled so on every screen). */
  demo: boolean;
  pull(req: PullRequest): PullResult;
}
