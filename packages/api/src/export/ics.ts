import type { Deadline } from "@payroll/contract";

/**
 * iCalendar text (RFC 5545). Plan 13 created the two helpers for its
 * calendar feeds; Plan 11 adds the deadline calendar on top: CRLF
 * line ends, lines folded at 75 octets, `\`, `;`, `,` and newlines
 * escaped in text values.
 */

/** Escapes backslash, semicolon, comma and newlines in a TEXT value. */
export function escapeIcsText(s: string): string {
  return s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,")
    .replace(/\r\n|\r|\n/g, "\\n");
}

/**
 * Folds a content line at 75 octets (UTF-8): continuation lines start
 * with one space. Multi-byte characters are never split.
 */
export function foldIcsLine(line: string): string {
  const out: string[] = [];
  let cur = "";
  let size = 0;
  for (const ch of line) {
    const n = Buffer.byteLength(ch, "utf8");
    const limit = out.length === 0 ? 75 : 74;
    if (size + n > limit) {
      out.push(cur);
      cur = "";
      size = 0;
    }
    cur += ch;
    size += n;
  }
  out.push(cur);
  return out.join("\r\n ");
}

const basicUtc = (d: Date) =>
  d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

const SUMMARY: Record<Deadline["kind"], string> = {
  "wps-salary": "WPS salary payment due",
  "gpssa-contribution": "GPSSA contribution due",
  "emiratisation-checkpoint": "Emiratisation checkpoint",
};

function summaryOf(d: Deadline): string {
  const p = d.period === null ? ""
    : ` for ${d.period.year}-${String(d.period.month).padStart(2, "0")}`;
  return `${SUMMARY[d.kind]}${p}`;
}

function descriptionOf(d: Deadline): string {
  const rules = d.rule.rules.map((r) => `${r.key}: ${r.status}`).join("; ");
  return [`Rule status: ${rules || "none"}`, d.rule.label,
    ...d.productDefaults].join("\n");
}

function event(d: Deadline, stamp: Date): string[] {
  return [
    "BEGIN:VEVENT",
    `UID:${d.id}@payroll`,
    `DTSTAMP:${basicUtc(stamp)}`,
    `DTSTART;VALUE=DATE:${d.dueDate.replace(/-/g, "")}`,
    `SUMMARY:${escapeIcsText(summaryOf(d))}`,
    `DESCRIPTION:${escapeIcsText(descriptionOf(d))}`,
    "END:VEVENT",
  ];
}

/** Plan 11: the deadline calendar as one VCALENDAR. */
export function toIcs(deadlines: Deadline[], stamp: Date): string {
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0",
    "PRODID:-//payroll//deadlines//EN", "CALSCALE:GREGORIAN",
    ...deadlines.flatMap((d) => event(d, stamp)), "END:VCALENDAR"];
  return lines.map((l) => `${foldIcsLine(l)}\r\n`).join("");
}
