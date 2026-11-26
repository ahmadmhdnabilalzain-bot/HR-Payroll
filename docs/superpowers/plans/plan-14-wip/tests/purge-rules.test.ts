import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { purgeDueAt, whatToPurge } from "../src/meetings/purge-rules";

const base = { endedAt: "2026-03-01T10:00:00.000Z",
  startsAt: "2026-03-01T09:00:00.000Z", durationMinutes: 60,
  retentionDays: 30 as number | null,
  eraseRequested: { recording: false, transcript: false, summary: false } };
const none = { recording: false, transcript: false, summary: false,
  items: false };
const all = { recording: true, transcript: true, summary: true,
  items: true };

describe("purge rules", () => {
  it("due 30 days after the end, not a second before", () => {
    expect(purgeDueAt(base.endedAt, 30)).toBe("2026-03-31T10:00:00.000Z");
    expect(whatToPurge({ ...base, now: "2026-03-31T09:59:59.000Z" }))
      .toEqual(none);
    expect(whatToPurge({ ...base, now: "2026-03-31T10:00:00.000Z" }))
      .toEqual(all);
  });
  it("no retention purges nothing by date", () => {
    expect(whatToPurge({ ...base, retentionDays: null,
      now: "2030-01-01T00:00:00.000Z" })).toEqual(none);
  });
  it("erase requests cascade down, never up", () => {
    const at = { ...base, now: "2026-03-02T00:00:00.000Z" };
    expect(whatToPurge({ ...at, eraseRequested: { recording: true,
      transcript: false, summary: false } })).toEqual(all);
    expect(whatToPurge({ ...at, eraseRequested: { recording: false,
      transcript: true, summary: false } })).toEqual({ ...all,
      recording: false });
    expect(whatToPurge({ ...at, eraseRequested: { recording: false,
      transcript: false, summary: true } })).toEqual({ recording: false,
      transcript: false, summary: true, items: true });
  });
  it("a meeting never ended uses its start plus duration", () => {
    expect(whatToPurge({ ...base, endedAt: null,
      now: "2026-03-31T10:00:00.000Z" })).toEqual(all);
  });
  it("the due date is after the end for any retention", () => {
    fc.assert(fc.property(fc.integer({ min: 1, max: 3650 }), (d) => {
      expect(Date.parse(purgeDueAt(base.endedAt, d)))
        .toBeGreaterThan(Date.parse(base.endedAt));
    }));
  });
});
