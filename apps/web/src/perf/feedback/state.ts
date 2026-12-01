import type { Role } from "../../demo/state";
import type { Pair } from "../switches/words";

/**
 * Continuous feedback: praise and suggestions between colleagues, the
 * requests that ask for them, and concerns about misuse. One slice.
 * The reducer checks what it can see in state (a non-empty id, a
 * self-feedback refusal, a reply only from someone asked); the screens
 * check that an id is a person on the roster.
 */

/** A value of the company, as the values module will hold it. Local
 * alias until perf/values/state.ts exists; the fields match it. */
export interface FeedbackValue {
  id: string;
  name: Pair;
  description: Pair;
  behaviours: Pair[];
}

export interface FeedbackEntry {
  id: number;
  fromId: string;
  toId: string;
  kind: "praise" | "suggestion";
  text: string;
  valueIds: string[];
  goalId: string | null;
  visibility: "private" | "manager";
  /** ISO date: the demo's today when it was given. */
  on: string;
  requestId: number | null;
}

export interface FeedbackRequest {
  id: number;
  byId: string;
  askedIds: string[];
  question: string;
  /** ISO date: the demo's today when it was asked. */
  on: string;
  answeredIds: string[];
  status: "open" | "answered";
}

/** What a concern is about: one entry, or one person. */
export type ConcernAbout =
  | { kind: "entry"; entryId: number }
  | { kind: "person"; personId: string };

export interface FeedbackConcern {
  id: number;
  byId: string;
  about: ConcernAbout;
  /** The people the concern names: the two ends of an entry, or the
   * person. HR sees the concern; these people never do. */
  namedIds: string[];
  text: string;
  /** ISO date: the demo's today when it was filed. */
  on: string;
  status: "open" | "closed";
  note: string | null;
  closedById: string | null;
  closedOn: string | null;
}

export interface FeedbackSlice {
  perfFeedback: FeedbackEntry[];
  perfRequests: FeedbackRequest[];
  perfConcerns: FeedbackConcern[];
  /** One counter for entries, requests and concerns. */
  nextFeedback: number;
}

interface Written {
  by: string;
  at: string;
}

export type FeedbackAction =
  | (Written & { type: "fb-give"; to: string; kind: "praise" | "suggestion";
    text: string; valueIds: string[]; goalId: string | null;
    visibility: "private" | "manager" })
  | (Written & { type: "fb-request"; askedIds: string[]; question: string })
  | (Written & { type: "fb-reply"; requestId: number;
    kind: "praise" | "suggestion"; text: string; valueIds: string[];
    goalId: string | null; visibility: "private" | "manager" })
  | (Written & { type: "fb-concern"; about: ConcernAbout; text: string })
  | (Written & { type: "fb-concern-close"; id: number; role: Role;
    note: string });

export const FEEDBACK_INITIAL: FeedbackSlice = {
  perfFeedback: [], perfRequests: [], perfConcerns: [], nextFeedback: 1,
};

const filled = (x: string): boolean => x.trim() !== "";
const uniq = (xs: readonly string[]): string[] =>
  [...new Set(xs.map((x) => x.trim()).filter(filled))];

/** Writes one entry: a praise or suggestion, given by `by` to `to`. */
function give(s: FeedbackSlice, a: Written & { to: string;
  kind: "praise" | "suggestion"; text: string; valueIds: string[];
  goalId: string | null; visibility: "private" | "manager";
  requestId: number | null }): FeedbackSlice {
  if (!filled(a.by) || !filled(a.to) || a.by === a.to) return s;
  if (!filled(a.text)) return s;
  const entry: FeedbackEntry = { id: s.nextFeedback, fromId: a.by,
    toId: a.to, kind: a.kind, text: a.text.trim(),
    valueIds: uniq(a.valueIds), goalId: a.goalId,
    visibility: a.visibility, on: a.at, requestId: a.requestId };
  return { ...s, perfFeedback: [entry, ...s.perfFeedback],
    nextFeedback: s.nextFeedback + 1 };
}

export function reduceFeedback<S extends FeedbackSlice>(s: S,
  a: FeedbackAction): S {
  switch (a.type) {
    case "fb-give":
      return give(s, { ...a, requestId: null }) as S;
    case "fb-request": {
      const asked = uniq(a.askedIds);
      if (!filled(a.by) || !filled(a.question) || asked.length === 0 ||
        asked.includes(a.by)) return s;
      const req: FeedbackRequest = { id: s.nextFeedback, byId: a.by,
        askedIds: asked, question: a.question.trim(), on: a.at,
        answeredIds: [], status: "open" };
      return { ...s, perfRequests: [req, ...s.perfRequests],
        nextFeedback: s.nextFeedback + 1 };
    }
    case "fb-reply": {
      const r = s.perfRequests.find((x) => x.id === a.requestId);
      if (r === undefined || r.status === "answered") return s;
      if (!r.askedIds.includes(a.by) || r.answeredIds.includes(a.by)) {
        return s;
      }
      const next = give(s, { by: a.by, at: a.at, to: r.byId,
        kind: a.kind, text: a.text, valueIds: a.valueIds,
        goalId: a.goalId, visibility: a.visibility, requestId: r.id });
      if (next === s) return s;
      const answeredIds = [...r.answeredIds, a.by];
      const status = answeredIds.length >= r.askedIds.length
        ? "answered" : "open";
      return { ...next, perfRequests: next.perfRequests.map((x) =>
        x.id === r.id ? { ...x, answeredIds, status } : x) } as S;
    }
    case "fb-concern": {
      if (!filled(a.by) || !filled(a.text)) return s;
      let namedIds: string[];
      if (a.about.kind === "entry") {
        const entryId = a.about.entryId;
        const e = s.perfFeedback.find((x) => x.id === entryId);
        if (e === undefined) return s;
        namedIds = [e.fromId, e.toId];
      } else {
        if (!filled(a.about.personId)) return s;
        namedIds = [a.about.personId];
      }
      const c: FeedbackConcern = { id: s.nextFeedback, byId: a.by,
        about: a.about, namedIds, text: a.text.trim(), on: a.at,
        status: "open", note: null, closedById: null, closedOn: null };
      return { ...s, perfConcerns: [c, ...s.perfConcerns],
        nextFeedback: s.nextFeedback + 1 };
    }
    case "fb-concern-close": {
      if (a.role !== "hr") return s;
      const c = s.perfConcerns.find((x) => x.id === a.id);
      if (c === undefined || c.status === "closed") return s;
      if (!filled(a.note)) return s;
      return { ...s, perfConcerns: s.perfConcerns.map((x) =>
        x.id === a.id ? { ...x, status: "closed", note: a.note.trim(),
          closedById: a.by, closedOn: a.at } : x) };
    }
  }
}
