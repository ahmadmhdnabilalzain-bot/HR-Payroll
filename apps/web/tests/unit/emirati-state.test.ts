import { describe, expect, it } from "vitest";
import {
  EMIRATI_INITIAL,
  reduceEmirati,
  type EmiratiOp,
  type EmiratiSlice,
} from "../../src/emirati/state";

/**
 * The Emirati records slice (LEDGER 24bt): a change that moves the
 * count is a proposal and counts only after a second person signs it
 * off; HR's own entries are kept as typed; nothing else changes.
 */
const run = (s: EmiratiSlice, op: EmiratiOp): EmiratiSlice =>
  reduceEmirati(s, { type: "emirati", ...op });
const propose = (s: EmiratiSlice, by = "hr-1"): EmiratiSlice =>
  run(s, { op: "propose", personId: "p1", patch: { skilled: true },
    reason: "Role needs a degree", by, on: "2026-11-01" });

describe("a change to the count", () => {
  it("is a proposal first and counts nothing yet", () => {
    const s = propose(EMIRATI_INITIAL);
    expect(s.emirati.pending).toHaveLength(1);
    expect(s.emirati.applied).toEqual({});
  });

  it("needs a reason and at least one field", () => {
    const blank = run(EMIRATI_INITIAL, { op: "propose", personId: "p1",
      patch: { skilled: true }, reason: "  ", by: "a", on: "d" });
    const empty = run(EMIRATI_INITIAL, { op: "propose", personId: "p1",
      patch: {}, reason: "why", by: "a", on: "d" });
    expect(blank).toBe(EMIRATI_INITIAL);
    expect(empty).toBe(EMIRATI_INITIAL);
  });

  it("cannot be signed off by the person who proposed it", () => {
    const s = run(propose(EMIRATI_INITIAL), { op: "signoff", id: "emi-1",
      by: "hr-1", on: "2026-11-02" });
    expect(s.emirati.pending[0]?.status).toBe("open");
    expect(s.emirati.applied).toEqual({});
  });

  it("counts once a second person signs it off, and only then", () => {
    const s = run(propose(EMIRATI_INITIAL), { op: "signoff", id: "emi-1",
      by: "gm-1", on: "2026-11-02" });
    expect(s.emirati.pending[0]).toMatchObject({ status: "signed-off",
      decidedBy: "gm-1" });
    expect(s.emirati.applied["p1"]).toEqual({ skilled: true });
  });

  it("is not applied when declined, and a decision stands", () => {
    let s = run(propose(EMIRATI_INITIAL), { op: "decline", id: "emi-1",
      by: "gm-1", on: "d", reason: "Not in this month's plan." });
    expect(s.emirati.applied).toEqual({});
    s = run(s, { op: "signoff", id: "emi-1", by: "gm-2", on: "d" });
    expect(s.emirati.pending[0]?.status).toBe("declined");
    expect(s.emirati.applied).toEqual({});
  });

  it("can be taken back only by its author while open", () => {
    const p = propose(EMIRATI_INITIAL);
    const other = run(p, { op: "withdraw", id: "emi-1", by: "gm-1" });
    expect(other.emirati.pending[0]?.status).toBe("open");
    const own = run(p, { op: "withdraw", id: "emi-1", by: "hr-1" });
    expect(own.emirati.pending[0]?.status).toBe("withdrawn");
  });
});

describe("HR's own entries", () => {
  it("keep a Nafis period only when it ends after it starts", () => {
    const bad = run(EMIRATI_INITIAL, { op: "period-add", personId: "p1",
      from: "2026-05-01", to: "2026-04-01", label: "x" });
    expect(bad).toBe(EMIRATI_INITIAL);
    const ok = run(EMIRATI_INITIAL, { op: "period-add", personId: "p1",
      from: "2026-05-01", to: "", label: " Programme " });
    expect(ok.emirati.nafis["p1"]?.periods).toEqual([{ id: "np-1",
      from: "2026-05-01", to: "", label: "Programme" }]);
    const gone = run(ok, { op: "period-remove", personId: "p1",
      id: "np-1" });
    expect(gone.emirati.nafis["p1"]?.periods).toEqual([]);
  });

  it("record the company facts, the emirate and a report to Nafis", () => {
    let s = run(EMIRATI_INITIAL, { op: "company",
      patch: { notified: "yes", notifiedOn: "2026-06-01" } });
    s = run(s, { op: "emirate", site: "hq", code: "DU" });
    s = run(s, { op: "reported", key: "p1:rev:1", by: "hr-1",
      on: "2026-11-03" });
    expect(s.emirati.company).toMatchObject({ notified: "yes",
      emirates: { hq: "DU" } });
    expect(s.emirati.reported["p1:rev:1"]).toEqual({ by: "hr-1",
      on: "2026-11-03" });
    s = run(s, { op: "unreport", key: "p1:rev:1" });
    expect(s.emirati.reported).toEqual({});
  });

  it("start from nothing known", () => {
    const c = EMIRATI_INITIAL.emirati.company;
    expect(c).toMatchObject({ notified: "unknown",
      activityListed: "unknown", regimeConfirmed: false });
  });
});
