import { describe, expect, it } from "vitest";
import { icsOf } from "../../src/meetings/ics";
import { MEETINGS_INITIAL } from "../../src/meetings/model";

const [first, second] = MEETINGS_INITIAL.meetings.items;

describe("icsOf", () => {
  it("writes floating local times and the link", () => {
    const t = icsOf(first!);
    expect(t).toContain("UID:MT-0001@");
    expect(t).toContain("DTSTART:20261027T090000");
    expect(t).toContain("DTEND:20261027T093000");
    expect(t).toContain("DTSTAMP:20261020T090000");
    expect(t).toContain("https://meet.example.test/zarqan-standup");
    expect(t).toContain("RRULE:FREQ=WEEKLY");
    expect(t).not.toContain("Z\r\n");
  });
  it("uses CRLF, escapes text and folds long lines", () => {
    const t = icsOf({ ...second!, title: "A, B; C", agenda: "x".repeat(200) });
    expect(t).toContain("SUMMARY:A\\, B\\; C");
    expect(t.split("\r\n").every((l) => l.length <= 75)).toBe(true);
    expect(t).toContain("RRULE:FREQ=WEEKLY;INTERVAL=2");
    expect(t.endsWith("\r\n")).toBe(true);
  });
});
