import { EngineError } from "../errors";
import { DEVICEWIRE_PACKS } from "../rules/devicewire-pack";
import { requireParam, selectPack } from "../rules/select";
import type { ParamValue, RulePack } from "../rules/types";

export type WireOverrides = Record<string, ParamValue> | undefined;

export interface WireParams {
  maxCodeLength: number;
  minYear: number;
  futureToleranceMinutes: number;
  maxRejectedKept: number;
  adminTag: string;
  biometricTags: readonly string[];
  maxShiftSeconds: number;
  maxExitSeconds: number;
  doubleTapSeconds: number;
  onlineMinutes: number;
  alertMinutes: number;
  workStartHour: number;
  workEndHour: number;
  quietWeekday: number;
}

function whole(pack: RulePack, key: string, ov: WireOverrides,
  min: number, max: number): number {
  const p = requireParam(pack, key, ov);
  if (typeof p.value !== "number" || !Number.isSafeInteger(p.value) ||
    p.value < min || p.value > max) {
    throw new EngineError("INVALID_PARAM",
      `param ${key} must be a whole number from ${min} to ${max}`,
      { key, value: String(p.value) });
  }
  return p.value;
}

function text(pack: RulePack, key: string, ov: WireOverrides): string {
  const p = requireParam(pack, key, ov);
  if (typeof p.value !== "string" || p.value === "") {
    throw new EngineError("INVALID_PARAM", `param ${key} must be text`,
      { key, value: String(p.value) });
  }
  return p.value;
}

/** Reads and checks the pack; an unsourced or bad value throws. */
export function loadWireParams(pack: RulePack, ov?: WireOverrides):
  WireParams {
  const w = (k: string, lo: number, hi: number) => whole(pack, k, ov, lo, hi);
  return {
    maxCodeLength: w("devicewireMaxCodeLength", 1, 200),
    minYear: w("devicewireMinYear", 1970, 2100),
    futureToleranceMinutes: w("devicewireFutureToleranceMinutes", 0, 1440),
    maxRejectedKept: w("devicewireMaxRejectedKept", 0, 1000),
    adminTag: text(pack, "devicewireAdminTag", ov),
    biometricTags: text(pack, "devicewireBiometricTags", ov).split(","),
    maxShiftSeconds: w("devicewireMaxShiftHours", 1, 72) * 3600,
    maxExitSeconds: w("devicewireMaxExitHours", 1, 72) * 3600,
    doubleTapSeconds: w("devicewireDoubleTapSeconds", 0, 3600),
    onlineMinutes: w("devicewireOnlineMinutes", 1, 1440),
    alertMinutes: w("devicewireAlertMinutes", 1, 10080),
    workStartHour: w("devicewireWorkStartHour", 0, 23),
    workEndHour: w("devicewireWorkEndHour", 1, 24),
    quietWeekday: w("devicewireQuietWeekday", 0, 6),
  };
}

/** The pack effective on an ISO date (the receiving day). */
export function wireParamsOn(onDate: string, ov?: WireOverrides):
  WireParams {
  return loadWireParams(selectPack(DEVICEWIRE_PACKS, onDate), ov);
}
