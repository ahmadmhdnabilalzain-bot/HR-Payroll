import type { Lang } from "../i18n/types";
import type { Shown } from "./model";
import { sFor, type Key, type S } from "./text";
import type { Category, PayMode, SuspEvent } from "./state";

export const STATUS_KEY: Record<Shown, Key> = { open: "stOpen",
  suspended: "stSuspended", starts: "stStarts", declined: "stDeclined",
  "taken-back": "stTakenBack", lifted: "stLifted", signed: "stSuspended" };

export const CAT_KEY: Record<Category, Key> = { investigation:
  "catInvestigation", conduct: "catConduct", safety: "catSafety",
  other: "catOther" };

export const MODE_KEY: Record<PayMode, Key> = { none: "mNone",
  full: "mFull", half: "mHalf", unpaid: "mUnpaid", hold: "mHold" };

export const EVENT_KEY: Record<SuspEvent["kind"], Key> = { opened:
  "evOpened", signed: "evSigned", declined: "evDeclined",
  "taken-back": "evTakenback", lifted: "evLifted", review: "evReview" };

export const en: S = sFor("en" satisfies Lang);
