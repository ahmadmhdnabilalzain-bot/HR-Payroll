import type { PunchDirection } from "@payroll/time-client/devices";
import type {
  ReaderFailure,
  SyncProblem,
} from "@payroll/time-client/devices";
import type { MessageKey, T } from "../i18n/t";
import type { ReaderRunRec } from "./state";

/** Screen words for the reader sync codes (both languages). */
const PROBLEM: Record<SyncProblem, MessageKey> = {
  device: "readersync.pDevice", person: "readersync.pPerson",
  time: "readersync.pTime", direction: "readersync.pDirection",
  "before-start-date": "readersync.pStart",
  "after-last-working-date": "readersync.pEnd" };

const FAILURE: Record<ReaderFailure, MessageKey> = {
  offline: "readersync.fOffline", timeout: "readersync.fTimeout",
  refused: "readersync.fRefused" };

export const problemWord = (p: SyncProblem, t: T): string =>
  t(PROBLEM[p]);
export const failureWord = (f: ReaderFailure, t: T): string =>
  t(FAILURE[f]);

export const dirWord = (d: PunchDirection | null, t: T): string =>
  t(d === "in" ? "readersync.dirIn" : d === "out" ? "readersync.dirOut"
    : "readersync.dirNone");

export function statusWord(r: ReaderRunRec, t: T): string {
  if (r.status === "ok") return t("readersync.statusOk");
  return t(r.retried ? "readersync.statusRetried"
    : "readersync.statusFailed");
}

/** `2026-10-27T07:45:12` as `2026-10-27 07:45` (digits read both ways). */
export const atText = (at: string | null, t: T): string =>
  at === null ? t("readersync.never")
    : `${at.slice(0, 10)} ${at.slice(11, 16)}`;
