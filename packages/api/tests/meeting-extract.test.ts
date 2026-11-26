import fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  normalizeQuote,
  validateExtraction,
  type ExtractSegment,
} from "../src/meetings/extract";

const SEGS: ExtractSegment[] = [
  { index: 0, startMs: 1000, endMs: 4000, label: "Speaker ?",
    text: "Sara will send the budget by Thursday" },
  { index: 1, startMs: 4000, endMs: 9000, label: "Speaker ?",
    text: "we will not send the report this week" },
  { index: 2, startMs: 9000, endMs: 12000, label: "Speaker ?",
    text: "Omar can you book the room" },
];
const NONE = new Map<string, string>();

const act = (o: Record<string, unknown>) => ({ text: "Do it",
  quote: "send the budget", segmentFrom: 0, segmentTo: 0,
  suggestedAssignee: null, suggestedDue: null, ...o });
const run = (actions: unknown[], points: unknown[] = []) =>
  validateExtraction(JSON.stringify({ points, actions }), SEGS, NONE);

describe("quote-anchored extraction", () => {
  it("extraction_rejects_unquoted_and_paraphrased", () => {
    expect(run([act({ quote: "Sara sends the budget" })]).rejected)
      .toEqual([{ kind: "item", reason: "QUOTE_NOT_FOUND" }]);
    expect(run([act({ segmentFrom: 2, segmentTo: 2 })]).rejected)
      .toEqual([{ kind: "item", reason: "QUOTE_NOT_FOUND" }]);
    expect(run([act({ quote: "  " })]).rejected)
      .toEqual([{ kind: "item", reason: "NO_QUOTE" }]);
    const own = run([act({ startMs: 99, endMs: 100 })]);
    expect(own.items[0]).toMatchObject({ startMs: 1000, endMs: 4000 });
    const due = run([act({ suggestedDue: "Friday" })]);
    expect(due.items[0]!.suggestedDue).toBeNull();
    expect(due.flags).toEqual(["DUE_NOT_IN_QUOTE"]);
    const neg = run([act({ quote: "send the report", segmentFrom: 1,
      segmentTo: 1 })]);
    expect(neg.items.length).toBe(1);
    expect(neg.items[0]!.segmentText).toContain("will not send the report");
  });

  it("a due date said in the quote is kept", () => {
    const r = run([act({ quote: "send the budget by Thursday",
      suggestedDue: "Thursday" })]);
    expect(r.items[0]!.suggestedDue).toBe("Thursday");
    expect(r.flags).toEqual([]);
  });

  it("extraction_quote_whitespace", () => {
    expect(run([act({ quote: "send  the   budget\n" })]).items.length)
      .toBe(1);
    expect(run([act({ quote: "Send the budget" })]).rejected[0]!.reason)
      .toBe("QUOTE_NOT_FOUND");
  });

  it("extraction_never_assigns", () => {
    const r = run([act({ quote: "Sara will send the budget",
      suggestedAssignee: "Sara" }), act({ quote: "book the room",
      segmentFrom: 2, segmentTo: 2, suggestedAssignee: "Ahmed" })]);
    expect(r.items[0]!.suggestedAssignee).toBe("Sara");
    expect(r.items[1]!.suggestedAssignee).toBeNull();
    expect(r.flags).toEqual(["ASSIGNEE_NOT_IN_QUOTE"]);
    for (const i of r.items) {
      expect(Object.keys(i)).not.toContain("assigneeUserId");
    }
    const mapped = validateExtraction(JSON.stringify({ points: [],
      actions: [act({ quote: "book the room", segmentFrom: 2, segmentTo: 2,
        suggestedAssignee: "Omar Ali" })] }), SEGS,
    new Map([["Speaker ?", "Omar Ali"]]));
    expect(mapped.items[0]!.suggestedAssignee).toBe("Omar Ali");
  });

  it("extraction_bad_output", () => {
    const nj = validateExtraction("not json", SEGS, NONE);
    expect(nj.items).toEqual([]);
    expect(nj.rejected).toEqual([{ kind: "item", reason: "NOT_JSON" }]);
    const extra = validateExtraction(JSON.stringify({ points: [],
      actions: [act({})], extra: 1 }), SEGS, NONE);
    expect(extra.items).toEqual([]);
    expect(extra.rejected).toEqual([{ kind: "item", reason: "SCHEMA" }]);
    expect(run([act({ segmentFrom: 7, segmentTo: 7 })]).rejected[0]!.reason)
      .toBe("BAD_SEGMENT");
    expect(run([act({ segmentFrom: 1, segmentTo: 0 })]).rejected[0]!.reason)
      .toBe("BAD_SEGMENT");
    const many = run(Array.from({ length: 51 }, (_, i) =>
      act({ text: `Item ${i}` })));
    expect(many.items.length).toBe(50);
    expect(many.rejected).toEqual([{ kind: "item", reason: "OVER_LIMIT" }]);
    expect(run([act({}), act({})]).rejected)
      .toEqual([{ kind: "item", reason: "DUPLICATE" }]);
  });

  it("accepted lines quote their segments and take their times", () => {
    const words = SEGS.flatMap((s) => s.text.split(" "));
    fc.assert(fc.property(fc.integer({ min: 0, max: 2 }),
      fc.integer({ min: 0, max: 2 }), fc.integer({ min: 0, max: 6 }),
      fc.integer({ min: 1, max: 4 }), (from, span, at, len) => {
        const to = Math.min(2, from + span);
        const quote = words.slice(at, at + len).join(" ");
        const r = run([act({ quote, segmentFrom: from, segmentTo: to })]);
        for (const i of r.items) {
          expect(normalizeQuote(i.segmentText)).toContain(
            normalizeQuote(i.quote));
          expect(i.startMs).toBe(SEGS[from]!.startMs);
          expect(i.endMs).toBe(SEGS[to]!.endMs);
        }
      }));
  });
});
