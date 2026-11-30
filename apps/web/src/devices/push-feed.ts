import {
  localToEpoch,
  directionOf,
  parsePunchBatch,
  wireParamsOn,
  type RejectCode,
} from "@payroll/engine/devicewire";
import {
  ADAPTERS,
  adapterById,
  DUBAI_OFFSET_MINUTES,
  type DeviceAdapter,
  type LineProblem,
  type NormalPunch,
} from "@payroll/time-client/devices";

/**
 * The generic punch-push line format as one more feed adapter for the
 * Import and Match flow. The parsing lives in the engine (`devicewire`,
 * windows and limits from its rule pack); this file only maps its
 * result onto the app's NormalPunch and line problems.
 *
 * OFF by default: today's adapters and screens are unchanged until the
 * company turns the feed on (`PUSH_FEED_ENABLED`, to be moved onto the
 * company's device settings by whoever owns that page).
 */
export const PUSH_FEED_ENABLED = false;

export const PUSH_ADAPTER_ID = "generic-push";
/** The code a pushed batch is filed under when the line has none. */
export const PUSH_DEVICE_CODE = "PUSH-01";

const PROBLEM: Record<RejectCode, LineProblem> = {
  NEEDS_CODE_AND_TIME: "fields",
  BAD_CODE: "badge",
  BAD_TIME: "time",
  TIME_BEFORE_MIN_YEAR: "date",
  TIME_IN_FUTURE: "time",
};

const BADGE = /^[A-Z0-9]{1,20}$/;

/**
 * One adapter for a device code, its offset from UTC in minutes and
 * the receiving moment as epoch seconds (the caller passes it in; the
 * Import page derives it from the demo AS_OF date).
 */
export function pushAdapter(asOfDate: string,
  deviceCode: string = PUSH_DEVICE_CODE,
  offsetMinutes: number = DUBAI_OFFSET_MINUTES): DeviceAdapter {
  const params = wireParamsOn(asOfDate);
  const nowEpoch = localToEpoch(`${asOfDate} 23:59:59`, offsetMinutes) ?? 0;
  return {
    id: PUSH_ADAPTER_ID,
    name: "Generic push",
    kinds: ["face", "fingerprint", "kiosk", "card"],
    sample: ["17\t2026-10-27 07:45:12\t0\t1",
      "17\t2026-10-27 16:30:05\t1\t1"],
    looks: (l) => /^\S+\t\d{4}-\d{2}-\d{2} \d{2}:\d{2}/.test(l.trim()),
    parseLine(line): NormalPunch | LineProblem {
      const b = parsePunchBatch(line, offsetMinutes, nowEpoch, params);
      const bad = b.rejected[0];
      if (bad !== undefined) return PROBLEM[bad.code];
      const p = b.punches[0];
      if (p === undefined) return "format";
      const badge = p.code.toUpperCase();
      if (!BADGE.test(badge)) return "badge";
      const dir = directionOf(p.statusCode,
        { kind: "TURNSTILE", direction: "BOTH" });
      return { deviceCode, badge, at: p.localTime.replace(" ", "T"),
        direction: dir === null ? null : dir === "IN" ? "in" : "out" };
    },
  };
}

/** The adapters Import and Register may offer, with the feed on or off. */
export function feedAdapters(asOfDate: string, on = PUSH_FEED_ENABLED):
  readonly DeviceAdapter[] {
  return on ? [...ADAPTERS, pushAdapter(asOfDate)] : ADAPTERS;
}

/** The adapter for an id among those on offer, or null. */
export function feedAdapterById(id: string, asOfDate: string,
  on = PUSH_FEED_ENABLED): DeviceAdapter | null {
  return on && id === PUSH_ADAPTER_ID ? pushAdapter(asOfDate)
    : adapterById(id);
}
