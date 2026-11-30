import { deepFreeze } from "../freeze";
import { sourceOf } from "../sources";
import type { ParamValue, RuleParam, RulePack } from "./types";

function conv(value: ParamValue): RuleParam {
  return { value, status: "convention", source: sourceOf("ENGINE_CONVENTION") };
}

/**
 * Windows, gaps and limits for the generic punch-push adapter and the
 * grouping of punches into shifts. None of these is a legal rule: they
 * are engineering conventions, each editable per company through an
 * explicit override. A value with no basis would be `unsourced`.
 */
const WIRE: Record<string, RuleParam> = {
  // Longest employee code a line may carry.
  devicewireMaxCodeLength: conv(24),
  // Punches before this year mean the device clock was never set.
  devicewireMinYear: conv(2000),
  // How far ahead of the receiving clock a punch may be (minutes).
  devicewireFutureToleranceMinutes: conv(10),
  // Rejected lines kept in the report of one batch.
  devicewireMaxRejectedKept: conv(20),
  // Tag words of the generic line format (see parse.ts).
  devicewireAdminTag: conv("OPLOG"),
  devicewireBiometricTags: conv("FP,FACE,BIODATA,BIOPHOTO,USERPIC"),
};

const GROUPING: Record<string, RuleParam> = {
  // A shift takes every later punch up to this long after its first.
  devicewireMaxShiftHours: conv(16),
  // A known exit up to this long after the first punch closes it.
  devicewireMaxExitHours: conv(20),
  // A repeat punch inside this window is a double tap.
  devicewireDoubleTapSeconds: conv(60),
};

const MONITOR: Record<string, RuleParam> = {
  devicewireOnlineMinutes: conv(5),
  devicewireAlertMinutes: conv(30),
  devicewireWorkStartHour: conv(6),
  devicewireWorkEndHour: conv(20),
  // 0 = Sunday ... 6 = Saturday: no silence alerts on this weekday.
  devicewireQuietWeekday: conv(0),
};

const DEVICEWIRE_2026: RulePack = {
  id: "devicewire",
  version: "2026-11-30",
  effectiveFrom: "2026-01-01",
  effectiveTo: null,
  params: { ...WIRE, ...GROUPING, ...MONITOR },
};

export const DEVICEWIRE_PACKS: readonly RulePack[] =
  deepFreeze([DEVICEWIRE_2026]);
