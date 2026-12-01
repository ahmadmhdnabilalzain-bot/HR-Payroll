import { describe, expect, it } from "vitest";
import {
  canSeeResults,
  choiceValid,
  pollPhase,
  pollResults,
} from "../../src/engage/polls/model";
import { reducePoll } from "../../src/engage/polls/state";
import {
  POLLS_INITIAL,
  type Poll,
  type PollVote,
} from "../../src/engage/polls/types";

const poll = (over: Partial<Poll> = {}): Poll => ({
  id: "pl-new-1",
  question: "Lunch on Friday?",
  options: ["Yes", "No", "Maybe"],
  kind: "single",
  audience: { kind: "company" },
  anonymous: false,
  minGroup: 5,
  opensOn: "2026-11-01",
  closesOn: "2026-11-30",
  closedNow: false,
  status: "published",
  shareWith: "author",
  createdBy: "emp-001",
  ...over,
});

const BEFORE = "2026-10-31";
const OPEN_DAY = "2026-11-15";
const AFTER = "2026-12-01";

const s0 = { xpolls: POLLS_INITIAL };
type Slice = typeof s0;

const publish = (def: Poll, today = BEFORE): Slice =>
  reducePoll(s0, { type: "poll-save", op: "publish", def, today });

const vote = (s: Slice, by: string, choice: string[],
  today = OPEN_DAY): Slice =>
  reducePoll(s, { type: "poll-vote", pollId: "pl-new-1", by, choice,
    today });

describe("poll phase", () => {
  it("is draft while the poll is not published", () => {
    expect(pollPhase(poll({ status: "draft" }), OPEN_DAY)).toBe("draft");
  });

  it("is scheduled before the opening date", () => {
    expect(pollPhase(poll(), BEFORE)).toBe("scheduled");
  });

  it("is open inside the window, both ends included", () => {
    expect(pollPhase(poll(), "2026-11-01")).toBe("open");
    expect(pollPhase(poll(), OPEN_DAY)).toBe("open");
    expect(pollPhase(poll(), "2026-11-30")).toBe("open");
  });

  it("is closed after the closing date", () => {
    expect(pollPhase(poll(), AFTER)).toBe("closed");
  });

  it("is closed when HR closed it early", () => {
    expect(pollPhase(poll({ closedNow: true }), OPEN_DAY))
      .toBe("closed");
  });
});

describe("poll results", () => {
  const votes: PollVote[] = [
    { by: "emp-001", choice: ["Yes"] },
    { by: "emp-002", choice: ["Yes"] },
    { by: "emp-003", choice: ["No"] },
    { by: "emp-004", choice: ["Maybe"] },
  ];

  it("hide counts below the group size", () => {
    const r = pollResults(poll({ minGroup: 5 }), votes);
    expect(r).toEqual({ total: 4, shown: false, min: 5, counts: null });
  });

  it("floor the group size at 5 even when set lower", () => {
    const r = pollResults(poll({ minGroup: 2 }), votes);
    expect(r.min).toBe(5);
    expect(r.shown).toBe(false);
    expect(r.counts).toBeNull();
  });

  it("show counts at the group size and above", () => {
    const more = [...votes, { by: "emp-005", choice: ["Yes"] }];
    const r = pollResults(poll({ minGroup: 5 }), more);
    expect(r.shown).toBe(true);
    expect(r.total).toBe(5);
    expect(r.counts).toEqual([
      { option: "Yes", n: 3 },
      { option: "No", n: 1 },
      { option: "Maybe", n: 1 },
    ]);
  });

  it("count every choice of a multi poll", () => {
    const multi = poll({ kind: "multi", minGroup: 5 });
    const picks: PollVote[] = [
      { choice: ["No", "Yes"] }, { choice: ["Yes"] },
      { choice: ["Yes", "Maybe"] }, { choice: ["No"] },
      { choice: ["Maybe"] },
    ];
    const r = pollResults(multi, picks);
    expect(r.counts).toEqual([
      { option: "Yes", n: 3 },
      { option: "No", n: 2 },
      { option: "Maybe", n: 2 },
    ]);
  });
});

describe("who may see results", () => {
  const reader = { me: "emp-009", reader: true };
  const author = { me: "emp-001", reader: false };
  const voter = { me: "emp-002", reader: false };

  it("lets HR and the General manager see any poll", () => {
    expect(canSeeResults(poll(), reader, false)).toBe(true);
  });

  it("lets the author see their own poll", () => {
    expect(canSeeResults(poll(), author, false)).toBe(true);
  });

  it("lets a plain voter see only when shared with voters and voted",
    () => {
      const p = poll({ shareWith: "voters" });
      expect(canSeeResults(p, voter, true)).toBe(true);
      expect(canSeeResults(p, voter, false)).toBe(false);
    });

  it("hides results from a voter when shared with the author only", () => {
    expect(canSeeResults(poll({ shareWith: "author" }), voter, true))
      .toBe(false);
  });
});

describe("choice validity", () => {
  const single = poll({ kind: "single" });
  const multi = poll({ kind: "multi" });

  it("needs exactly one option for a single poll", () => {
    expect(choiceValid(single, ["Yes"])).toBe(true);
    expect(choiceValid(single, [])).toBe(false);
    expect(choiceValid(single, ["Yes", "No"])).toBe(false);
  });

  it("needs at least one option for a multi poll", () => {
    expect(choiceValid(multi, ["Yes"])).toBe(true);
    expect(choiceValid(multi, ["Yes", "No"])).toBe(true);
    expect(choiceValid(multi, [])).toBe(false);
  });

  it("refuses a duplicate option", () => {
    expect(choiceValid(multi, ["Yes", "Yes"])).toBe(false);
  });

  it("refuses an option the poll does not have", () => {
    expect(choiceValid(single, ["Blue"])).toBe(false);
    expect(choiceValid(multi, ["Yes", "Blue"])).toBe(false);
  });
});

describe("poll reducer", () => {
  it("saves a draft, then publish stores the published poll", () => {
    const draft = reducePoll(s0, { type: "poll-save", op: "save",
      def: poll({ status: "draft" }), today: BEFORE });
    expect(draft.xpolls.defs["pl-new-1"]?.status).toBe("draft");
    const pub = reducePoll(draft, { type: "poll-save", op: "publish",
      def: poll(), today: BEFORE });
    expect(pub.xpolls.defs["pl-new-1"]?.status).toBe("published");
  });

  it("moves the id counter only when the id matches it", () => {
    const fresh = publish(poll({ id: "pl-new-1" }));
    expect(fresh.xpolls.next).toBe(2);
    const other = reducePoll(s0, { type: "poll-save", op: "save",
      def: poll({ id: "pl-7" }), today: BEFORE });
    expect(other.xpolls.next).toBe(1);
  });

  it("refuses a vote on a draft", () => {
    const s = reducePoll(s0, { type: "poll-save", op: "save",
      def: poll({ status: "draft" }), today: OPEN_DAY });
    expect(vote(s, "emp-002", ["Yes"])).toBe(s);
  });

  it("refuses a vote before the poll opens", () => {
    const s = publish(poll());
    expect(vote(s, "emp-002", ["Yes"], BEFORE)).toBe(s);
  });

  it("refuses a vote after the poll closes", () => {
    const s = publish(poll());
    expect(vote(s, "emp-002", ["Yes"], AFTER)).toBe(s);
  });

  it("refuses a vote on a poll HR closed early", () => {
    const s = publish(poll({ closedNow: true }));
    expect(vote(s, "emp-002", ["Yes"])).toBe(s);
  });

  it("allows one vote per person", () => {
    const s1 = vote(publish(poll()), "emp-002", ["Yes"]);
    expect(s1.xpolls.voted["pl-new-1"]).toEqual(["emp-002"]);
    expect(vote(s1, "emp-002", ["No"])).toBe(s1);
  });

  it("refuses a choice that is not valid for the poll", () => {
    const s = publish(poll());
    expect(vote(s, "emp-002", ["Yes", "No"])).toBe(s);
    expect(vote(s, "emp-002", ["Blue"])).toBe(s);
  });

  it("stores no name on an anonymous vote", () => {
    const s = vote(publish(poll({ anonymous: true })), "emp-002", ["No"]);
    const v = s.xpolls.votes["pl-new-1"]?.[0];
    expect(v).toBeDefined();
    expect("by" in (v ?? {})).toBe(false);
    expect(v?.choice).toEqual(["No"]);
    expect(s.xpolls.voted["pl-new-1"]).toEqual(["emp-002"]);
  });

  it("stores the name on a named vote", () => {
    const s = vote(publish(poll()), "emp-002", ["No"]);
    expect(s.xpolls.votes["pl-new-1"]?.[0]?.by).toBe("emp-002");
  });

  it("keeps votes sorted by content, not by time", () => {
    let s = publish(poll({ kind: "multi" }));
    s = vote(s, "emp-001", ["Yes"]);
    s = vote(s, "emp-002", ["Maybe"]);
    s = vote(s, "emp-003", ["Yes", "No"]);
    const order = s.xpolls.votes["pl-new-1"]?.map((v) => v.choice);
    expect(order).toEqual([["Maybe"], ["No", "Yes"], ["Yes"]]);
  });

  it("sorts the choice inside a stored vote", () => {
    const s = vote(publish(poll({ kind: "multi" })), "emp-002",
      ["Yes", "Maybe"]);
    expect(s.xpolls.votes["pl-new-1"]?.[0]?.choice)
      .toEqual(["Maybe", "Yes"]);
  });
});
