import type { ConsentEvent, TrailSample } from "./types";

/**
 * The consent gate. A person's record is append-only: each decision is
 * a new entry with its time, never an edit. Sampling needs both the
 * company switch on and the person's latest decision to be "agree".
 */
export function latestConsent(events: readonly ConsentEvent[])
  : ConsentEvent | null {
  let last: ConsentEvent | null = null;
  for (const e of events) if (last === null || e.at >= last.at) last = e;
  return last;
}

export const consentActive = (events: readonly ConsentEvent[]): boolean =>
  latestConsent(events)?.decision === "agree";

/** Company switch on AND a current agreement: the only way to sample. */
export const samplingAllowed = (companyOn: boolean,
  events: readonly ConsentEvent[]): boolean =>
  companyOn && consentActive(events);

/** Was the person agreed at this local time (by the record so far)? */
export function agreedAt(events: readonly ConsentEvent[], at: string)
  : boolean {
  let state: ConsentEvent["decision"] | null = null;
  const sorted = [...events].sort((a, b) => a.at.localeCompare(b.at));
  for (const e of sorted) {
    if (e.at > at) break;
    state = e.decision;
  }
  return state === "agree";
}

/** Drops any sample taken while there was no agreement. */
export const withinConsent = <S extends Pick<TrailSample, "at">>(
  samples: readonly S[], events: readonly ConsentEvent[]): S[] =>
  samples.filter((s) => agreedAt(events, s.at));
