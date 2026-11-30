import { PRODUCT_NAME } from "../brand";
import { endTime, type Meeting } from "./model";

/**
 * A meeting as an iCalendar file (pure). Times are floating local
 * time, as the meeting is: the company's own day. DTSTAMP is the
 * meeting's own `on`, never a clock.
 */
const esc = (t: string): string => t.replace(/\\/g, "\\\\")
  .replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");

const stampOf = (date: string, time: string): string =>
  `${date.replace(/-/g, "")}T${time.replace(":", "")}00`;

/** Fold a line at 75 characters, as the format asks. */
function fold(line: string): string {
  const out: string[] = [];
  for (let i = 0; i < line.length; i += 74) {
    out.push((i === 0 ? "" : " ") + line.slice(i, i + 74));
  }
  return out.join("\r\n");
}

const RULE = { weekly: "FREQ=WEEKLY", fortnightly: "FREQ=WEEKLY;INTERVAL=2" };

export function icsOf(m: Meeting): string {
  const desc = [m.agenda, m.link === "" ? "" : m.link]
    .filter((x) => x !== "").join("\n");
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0",
    `PRODID:-//${PRODUCT_NAME.en}//Meetings//EN`, "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT", `UID:${m.id}@mubinflow.invalid`,
    `DTSTAMP:${stampOf(m.on.slice(0, 10), m.on.slice(11, 16) || "00:00")}`,
    `DTSTART:${stampOf(m.date, m.time)}`,
    `DTEND:${stampOf(m.date, endTime(m.time, m.durationMin))}`,
    `SUMMARY:${esc(m.title)}`,
    ...(desc === "" ? [] : [`DESCRIPTION:${esc(desc)}`]),
    ...(m.link === "" ? [] : [`URL:${m.link}`]),
    ...(m.repeat === "none" ? [] : [`RRULE:${RULE[m.repeat]}`]),
    ...(m.cancelled === null ? [] : ["STATUS:CANCELLED"]),
    "END:VEVENT", "END:VCALENDAR"];
  return lines.map(fold).join("\r\n") + "\r\n";
}
