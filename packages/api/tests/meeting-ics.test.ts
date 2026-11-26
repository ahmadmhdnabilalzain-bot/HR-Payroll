import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { meetingInviteIcs, type InviteInput } from "../src/meetings/ics";
import { parseRoomName, roomName } from "../src/meetings/room-name";

const base: InviteInput = {
  id: "00000000-0000-4000-8000-000000000e01", title: "Planning",
  startsAt: "2026-03-02T06:00:00.000Z", endsAt: "2026-03-02T06:30:00.000Z",
  sequence: 0, status: "scheduled", recordingMode: "off",
  organiser: { name: "Sara", email: "sara@example.com" },
  attendee: { name: "Omar", email: "omar@example.com" },
  joinUrl: "https://app.example.test/meetings/x",
};
const STAMP = new Date("2026-03-01T08:00:00.000Z");
const lines = (s: string) => s.split("\r\n");

describe("meeting invite ICS", () => {
  it("ics_request", () => {
    const t = meetingInviteIcs(base, STAMP);
    const l = lines(t);
    expect(l).toContain("DTSTART:20260302T060000Z");
    expect(l).toContain("DTEND:20260302T063000Z");
    expect(l).toContain("METHOD:REQUEST");
    expect(l).toContain("SEQUENCE:0");
    expect(l).toContain("STATUS:CONFIRMED");
    expect(l.filter((x) => x.startsWith("ATTENDEE")).length).toBe(1);
    expect(t.replace(/\r\n /g, "")).toContain(
      "This meeting will not be recorded.");
  });

  it("ics_cancel", () => {
    const t = meetingInviteIcs({ ...base, status: "cancelled",
      sequence: 2 }, STAMP);
    const l = lines(t);
    expect(l).toContain("METHOD:CANCEL");
    expect(l).toContain("STATUS:CANCELLED");
    expect(l).toContain("SEQUENCE:2");
    expect(l).toContain(`UID:meeting-${base.id}@payroll`);
    const w = meetingInviteIcs({ ...base, recordingMode: "with-consent" },
      STAMP).replace(/\r\n /g, "");
    expect(w).toContain("recorded only if everyone in it agrees");
  });

  it("ics_format", () => {
    const t = meetingInviteIcs({ ...base, title: "A, B; C\\ D " +
      "x".repeat(120) }, STAMP);
    expect(t.endsWith("\r\n")).toBe(true);
    expect(t.replace(/\r\n/g, "")).not.toMatch(/[\r\n]/);
    for (const l of lines(t)) {
      expect(Buffer.byteLength(l, "utf8")).toBeLessThanOrEqual(75);
    }
    expect(t.replace(/\r\n /g, "")).toContain("SUMMARY:A\\, B\\; C\\\\ D");
  });

  it("room_name_round_trip", () => {
    fc.assert(fc.property(fc.uuid(), fc.uuid(), (a, b) => {
      expect(parseRoomName(roomName(a, b))).toEqual({ companyId: a,
        meetingId: b });
    }));
    expect(parseRoomName("x")).toBeNull();
    expect(roomName("00000000-0000-4000-8000-00000000000a", base.id))
      .not.toContain("-");
  });
});
