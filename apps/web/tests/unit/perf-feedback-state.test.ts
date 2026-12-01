import { describe, expect, it } from "vitest";
import {
  FEEDBACK_INITIAL,
  type FeedbackSlice,
  reduceFeedback,
} from "../../src/perf/feedback/state";

const AT = "2026-12-01";
const s0: FeedbackSlice = { ...FEEDBACK_INITIAL };

const give = (s: FeedbackSlice, over: Partial<{ by: string; to: string;
  text: string; kind: "praise" | "suggestion"; valueIds: string[];
  goalId: string | null; visibility: "private" | "manager" }> = {}) =>
  reduceFeedback(s, { type: "fb-give", by: over.by ?? "emp-002",
    to: over.to ?? "emp-001", kind: over.kind ?? "praise",
    text: over.text ?? "Thank you for the close.",
    valueIds: over.valueIds ?? [], goalId: over.goalId ?? null,
    visibility: over.visibility ?? "private", at: AT });

describe("feedback reducer: giving", () => {
  it("starts empty with the counter at 1", () => {
    expect(FEEDBACK_INITIAL).toEqual({ perfFeedback: [], perfRequests: [],
      perfConcerns: [], nextFeedback: 1 });
  });

  it("gives praise and writes one entry, newest first", () => {
    const s = give(s0);
    expect(s.perfFeedback).toHaveLength(1);
    const e = s.perfFeedback[0];
    expect(e).toMatchObject({ id: 1, fromId: "emp-002", toId: "emp-001",
      kind: "praise", visibility: "private", on: AT, requestId: null,
      goalId: null, valueIds: [] });
    expect(s.nextFeedback).toBe(2);
    const t = give(s, { text: "Second one", kind: "suggestion" });
    expect(t.perfFeedback[0]?.id).toBe(2);
    expect(t.perfFeedback[0]?.kind).toBe("suggestion");
  });

  it("gives a suggestion linked to a goal and tagged with values", () => {
    const s = give(s0, { kind: "suggestion", goalId: "obj-7",
      valueIds: ["v-1", "v-1", "v-2"], visibility: "manager" });
    expect(s.perfFeedback[0]).toMatchObject({ kind: "suggestion",
      goalId: "obj-7", valueIds: ["v-1", "v-2"], visibility: "manager" });
  });

  it("trims the text it keeps", () => {
    const s = give(s0, { text: "  Well done.  " });
    expect(s.perfFeedback[0]?.text).toBe("Well done.");
  });

  it("refuses feedback to oneself", () => {
    expect(give(s0, { by: "emp-001", to: "emp-001" })).toBe(s0);
  });

  it("refuses empty text or an empty id", () => {
    expect(give(s0, { text: "   " })).toBe(s0);
    expect(give(s0, { by: "" })).toBe(s0);
    expect(give(s0, { to: " " })).toBe(s0);
  });
});

describe("feedback reducer: requests and replies", () => {
  const ask = (s: FeedbackSlice, askedIds: string[], by = "emp-001") =>
    reduceFeedback(s, { type: "fb-request", by, askedIds,
      question: "What should I keep doing?", at: AT });

  it("asks named colleagues, open until each has replied", () => {
    const s = ask(s0, ["emp-002", "emp-003"]);
    expect(s.perfRequests[0]).toMatchObject({ id: 1, byId: "emp-001",
      askedIds: ["emp-002", "emp-003"], status: "open", answeredIds: [] });
    expect(s.nextFeedback).toBe(2);
  });

  it("refuses a request with nobody asked, or asking oneself", () => {
    expect(ask(s0, [])).toBe(s0);
    expect(ask(s0, ["emp-001"])).toBe(s0);
  });

  it("turns a reply into a normal entry linked to the request", () => {
    const s = ask(s0, ["emp-002"]);
    const r = reduceFeedback(s, { type: "fb-reply", requestId: 1,
      by: "emp-002", kind: "praise", text: "Clear summaries.",
      valueIds: [], goalId: null, visibility: "manager", at: AT });
    expect(r.perfFeedback[0]).toMatchObject({ fromId: "emp-002",
      toId: "emp-001", requestId: 1, visibility: "manager" });
    expect(r.perfRequests[0]?.status).toBe("answered");
    expect(r.perfRequests[0]?.answeredIds).toEqual(["emp-002"]);
  });

  it("refuses a reply from someone not asked, or a second reply", () => {
    const s = ask(s0, ["emp-002", "emp-003"]);
    const reply = (st: FeedbackSlice, by: string) =>
      reduceFeedback(st, { type: "fb-reply", requestId: 1, by,
        kind: "suggestion", text: "Shorter notes.", valueIds: [],
        goalId: null, visibility: "private", at: AT });
    expect(reply(s, "emp-009")).toBe(s);
    const once = reply(s, "emp-002");
    expect(reply(once, "emp-002")).toBe(once);
    expect(once.perfRequests[0]?.status).toBe("open");
    expect(reply(once, "emp-003").perfRequests[0]?.status).toBe("answered");
  });

  it("refuses a reply to an unknown request", () => {
    expect(reduceFeedback(s0, { type: "fb-reply", requestId: 9,
      by: "emp-002", kind: "praise", text: "Hi", valueIds: [],
      goalId: null, visibility: "private", at: AT })).toBe(s0);
  });
});

describe("feedback reducer: concerns", () => {
  const withEntry = give(s0, { by: "emp-002", to: "emp-001" });

  it("files a concern about an entry, naming both ends", () => {
    const s = reduceFeedback(withEntry, { type: "fb-concern", by: "emp-003",
      about: { kind: "entry", entryId: 1 }, text: "Used to pressure me.",
      at: AT });
    expect(s.perfConcerns[0]).toMatchObject({ byId: "emp-003",
      status: "open", namedIds: ["emp-002", "emp-001"], note: null });
  });

  it("files a concern about a person", () => {
    const s = reduceFeedback(s0, { type: "fb-concern", by: "emp-003",
      about: { kind: "person", personId: "emp-004" }, text: "Odd pattern.",
      at: AT });
    expect(s.perfConcerns[0]?.namedIds).toEqual(["emp-004"]);
  });

  it("refuses a concern about an entry that does not exist", () => {
    expect(reduceFeedback(s0, { type: "fb-concern", by: "emp-003",
      about: { kind: "entry", entryId: 42 }, text: "x", at: AT })).toBe(s0);
  });

  it("closes with a note when HR does it", () => {
    const filed = reduceFeedback(withEntry, { type: "fb-concern",
      by: "emp-003", about: { kind: "entry", entryId: 1 }, text: "Odd.",
      at: AT });
    const id = filed.perfConcerns[0]?.id ?? 0;
    const closed = reduceFeedback(filed, { type: "fb-concern-close", id,
      by: "emp-010", role: "hr", note: "Spoke to both. Resolved.", at: AT });
    expect(closed.perfConcerns[0]).toMatchObject({ status: "closed",
      note: "Spoke to both. Resolved.", closedById: "emp-010" });
  });

  it("refuses a close by anyone but HR, without a note, or twice", () => {
    const filed = reduceFeedback(withEntry, { type: "fb-concern",
      by: "emp-003", about: { kind: "entry", entryId: 1 }, text: "Odd.",
      at: AT });
    const id = filed.perfConcerns[0]?.id ?? 0;
    const close = (st: FeedbackSlice, role: "hr" | "gm" | "manager",
      note: string) => reduceFeedback(st, { type: "fb-concern-close", id,
        by: "emp-010", role, note, at: AT });
    expect(close(filed, "gm", "Done.")).toBe(filed);
    expect(close(filed, "hr", " ")).toBe(filed);
    const done = close(filed, "hr", "Done.");
    expect(close(done, "hr", "Again.")).toBe(done);
  });
});
