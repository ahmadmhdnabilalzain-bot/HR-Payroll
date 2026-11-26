import type { Deadline } from "@payroll/contract";

/**
 * Pure iCalendar writer (RFC 5545): CRLF line ends, lines folded at 75
 * octets, `\`, `;`, `,` and newlines escaped in text values.
 */
export function escapeText(s: string): string {
  return s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,")
    .replace(/\r?\n/g, "\\n");
}

/** Folds at 75 octets without splitting a UTF-8 character. */
export function fold(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let size = 0;
  for (const ch of line) {
    const n = Buffer.byteLength(ch);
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
  return out.map((l, i) => (i === 0 ? l : ` ${l}`));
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
  const notes = [`Rule status: ${rules || "none"}`, d.rule.label,
    ...d.productDefaults];
  return notes.join("\n");
}

function event(d: Deadline, stamp: Date): string[] {
  return [
    "BEGIN:VEVENT",
    `UID:${d.id}@payroll`,
    `DTSTAMP:${basicUtc(stamp)}`,
    `DTSTART;VALUE=DATE:${d.dueDate.replace(/-/g, "")}`,
    `SUMMARY:${escapeText(summaryOf(d))}`,
    `DESCRIPTION:${escapeText(descriptionOf(d))}`,
    "END:VEVENT",
  ];
}

export function toIcs(deadlines: Deadline[], stamp: Date): string {
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0",
    "PRODID:-//payroll//deadlines//EN", "CALSCALE:GREGORIAN",
    ...deadlines.flatMap((d) => event(d, stamp)), "END:VCALENDAR"];
  return lines.flatMap(fold).map((l) => `${l}\r\n`).join("");
}
