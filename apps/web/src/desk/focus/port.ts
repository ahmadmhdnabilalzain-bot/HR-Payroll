import type { PortAdapterInfo } from "../port";

/**
 * One meeting on the company's calendar, as the desk may read it.
 *
 * THE CONTRACT IS DELIBERATELY NARROW. It carries a day, a start and an
 * end, who organised it and who is attending, and an opaque reference.
 * It has NO title, NO body, NO notes, NO location, NO call link and NO
 * response or transcript text, and an adapter must not return them:
 * nothing is read from what a meeting is about. A person's private
 * calendar entries are out of scope for the same reason. A focus
 * check needs only when, how long and who.
 */
export interface CalendarEvent {
  /** An opaque reference, one per occurrence ("MT-0001@2026-10-27"). */
  ref: string;
  /** ISO day. */
  date: string;
  /** "HH:MM", local to the company. */
  start: string;
  /** "HH:MM", on the same day. */
  end: string;
  organiserId: string;
  /** Everyone attending, the organiser included. */
  attendeeIds: readonly string[];
}

/** The company's calendar system, as a port (see ../port.ts). */
export interface CalendarPort {
  info: PortAdapterInfo;
  /** The occurrences from `from` to `to`, both ISO days, inclusive. */
  events(from: string, to: string): readonly CalendarEvent[];
}
