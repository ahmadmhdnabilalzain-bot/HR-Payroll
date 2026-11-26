import { escapeIcsText, foldIcsLine } from "../export/ics";

/**
 * Pure. One participant's own invite (RFC 5545). Only the organiser
 * and the requesting attendee are named (Ruling 26): colleagues'
 * addresses are never spread through calendar files.
 */
export interface InviteInput {
  id: string;
  title: string;
  startsAt: string;
  endsAt: string;
  sequence: number;
  status: "scheduled" | "live" | "ended" | "cancelled";
  recordingMode: "off" | "with-consent";
  organiser: { name: string; email: string };
  attendee: { name: string; email: string };
  joinUrl: string;
}

/** `20260302T060000Z` from an ISO instant. */
export function icsUtc(iso: string): string {
  return new Date(iso).toISOString().replace(/[-:]/g, "")
    .replace(/\.\d{3}/, "");
}

/** A CN parameter value: quoted, with quotes and controls removed. */
function cn(name: string): string {
  // eslint-disable-next-line no-control-regex
  return `"${name.replace(/["\u0000-\u001f\u007f]/g, "")}"`;
}

function description(m: InviteInput): string {
  const rec = m.recordingMode === "off"
    ? "This meeting will not be recorded."
    : "This meeting is recorded only if everyone in it agrees.";
  return `Join in the app: ${m.joinUrl}\n${rec}`;
}

export function meetingInviteIcs(m: InviteInput, stamp: Date): string {
  const cancelled = m.status === "cancelled";
  const lines = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//payroll//meetings//EN",
    `METHOD:${cancelled ? "CANCEL" : "REQUEST"}`, "BEGIN:VEVENT",
    `UID:meeting-${m.id}@payroll`, `SEQUENCE:${m.sequence}`,
    `DTSTAMP:${icsUtc(stamp.toISOString())}`,
    `DTSTART:${icsUtc(m.startsAt)}`, `DTEND:${icsUtc(m.endsAt)}`,
    `SUMMARY:${escapeIcsText(m.title)}`,
    `ORGANIZER;CN=${cn(m.organiser.name)}:mailto:${m.organiser.email}`,
    `ATTENDEE;CN=${cn(m.attendee.name)};ROLE=REQ-PARTICIPANT;RSVP=FALSE:` +
      `mailto:${m.attendee.email}`,
    `STATUS:${cancelled ? "CANCELLED" : "CONFIRMED"}`,
    `DESCRIPTION:${escapeIcsText(description(m))}`,
    "END:VEVENT", "END:VCALENDAR",
  ];
  return lines.map(foldIcsLine).join("\r\n") + "\r\n";
}
