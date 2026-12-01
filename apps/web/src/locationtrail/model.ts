import {
  buildDayTrail,
  consentActive,
  DEMO_SITES,
  latestConsent,
  samplingAllowed,
  type ConsentEvent,
  type TrailRow,
} from "@payroll/time-client/location-trail";
import type { DemoData } from "../demo/data/types";
import type { Role } from "../demo/state";
import { AREAS } from "./areas";
import { eventsOf, type LtState } from "./state";

/**
 * Who may open each page, read from the area definitions (areas.ts),
 * so the rule is written once. A read-only seat (the chairman) opens
 * nothing here: location points are personal data, not a report.
 */
export type TrailPage = "setup" | "consent" | "me" | "people" | "person";

const AREA_OF: Record<TrailPage, string> = {
  setup: "time.location-trail-setup", people: "time.location-trail",
  person: "time.location-trail", consent: "me.location-trail",
  me: "me.location-trail",
};

export const rolesOf = (page: TrailPage): readonly Role[] =>
  AREAS.find((a) => a.id === AREA_OF[page])?.roles ?? [];

export const mayOpenPage = (role: Role, page: TrailPage,
  readOnly = false): boolean => !readOnly && rolesOf(page).includes(role);

/** Only HR changes the company switch and the retention limit. */
export const mayChangeSetup = (role: Role, readOnly = false): boolean =>
  !readOnly && role === "hr";

/** The visible indicator: on whenever points may be taken. */
export const trackingOn = (w: LtState, id: string): boolean =>
  samplingAllowed(w.companyOn, eventsOf(w, id));

export type ConsentWord = "none" | "agreed" | "withdrawn";

export function consentWord(events: readonly ConsentEvent[])
  : ConsentWord {
  const last = latestConsent(events);
  return last === null ? "none" : last.decision === "agree" ? "agreed"
    : "withdrawn";
}

/** A person's day trail, from the points in view. */
export function trailOf(w: LtState, id: string, date: string)
  : TrailRow[] {
  return buildDayTrail(w.samples.filter((s) => s.employeeId === id),
    date, DEMO_SITES);
}

export interface PersonRow {
  employeeId: string;
  name: string;
  consent: ConsentWord;
  /** Time of the latest decision, or null. */
  since: string | null;
  points: number;
}

/** Everyone on file, with their consent state and today's points. */
export function peopleRows(w: LtState, d: DemoData, date: string,
  lang: "en" | "ar"): PersonRow[] {
  return d.employees().map((e) => {
    const ev = eventsOf(w, e.id);
    return { employeeId: e.id, name: e.name[lang],
      consent: consentWord(ev), since: latestConsent(ev)?.at ?? null,
      points: trailOf(w, e.id, date).length };
  });
}

/** The figure on the people page: decided, less withdrawn, agreed. */
export function consentCounts(w: LtState): { decided: number;
  withdrawn: number; agreed: number } {
  const all = Object.values(w.consents).filter((e) => e.length > 0);
  const agreed = all.filter((e) => consentActive(e)).length;
  return { decided: all.length, withdrawn: all.length - agreed, agreed };
}

/** `2026-12-01T09:00` as `09:00` (digits read both ways). */
export const timeText = (at: string): string => at.slice(11, 16);
