import type { Role } from "../demo/state";
import { hireplusOn } from "../hireplus/mirror";
import { savedFor, tagsOf, undoable, type Stamp, type TagEntry }
  from "./entries";
import { cleanTag, keyOf, searchOk, SEARCHES_PER_VIEWER, tagProblem }
  from "./rules";

/**
 * Candidate tags and saved searches: one slice, one log. Every step
 * names who, their role and the demo's date, and has an undo. A refused
 * step returns the same state object, so no audit line is written for
 * it. Off unless the `tags` hiring extra is on (both switches).
 */
export interface CandTagSlice {
  candTagLog: TagEntry[];
  nextCandTag: number;
}

export const CANDTAG_INITIAL: CandTagSlice = { candTagLog: [],
  nextCandTag: 1 };

export type CandTagAction =
  | { type: "candtag-add"; candId: string; tag: string; st: Stamp }
  | { type: "candtag-remove"; candId: string; tag: string; st: Stamp }
  | { type: "candtag-search-save"; name: string; query: string;
    tags: string[]; stage: string; st: Stamp }
  | { type: "candtag-search-delete"; saveId: number; st: Stamp }
  | { type: "candtag-undo"; id: number; st: Stamp };

export const CANDTAG_TYPES = {
  "candtag-add": true, "candtag-remove": true,
  "candtag-search-save": true, "candtag-search-delete": true,
  "candtag-undo": true,
} as const;

/** Only HR edits tags. HR, the General manager and a manager may keep
 * searches (each sees only the candidates they may open). */
const SEARCHERS: readonly Role[] = ["hr", "gm", "manager"];

export function reduceCandTags<S extends CandTagSlice>(s: S,
  a: CandTagAction): S {
  if (!hireplusOn("tags")) return s;
  const id = s.nextCandTag;
  const base = { id, by: a.st.by, role: a.st.role, at: a.st.at,
    undone: false };
  const put = (e: TagEntry): S => ({ ...s, candTagLog: [...s.candTagLog,
    e], nextCandTag: id + 1 });
  switch (a.type) {
    case "candtag-add": {
      if (a.st.role !== "hr") return s;
      if (tagProblem(a.tag, tagsOf(s.candTagLog, a.candId)) !== null) {
        return s;
      }
      return put({ ...base, kind: "tag-add", candId: a.candId,
        tag: cleanTag(a.tag) });
    }
    case "candtag-remove": {
      if (a.st.role !== "hr") return s;
      const have = tagsOf(s.candTagLog, a.candId).find((x) =>
        keyOf(x) === keyOf(a.tag));
      if (have === undefined) return s;
      return put({ ...base, kind: "tag-remove", candId: a.candId,
        tag: have });
    }
    case "candtag-search-save": {
      if (!SEARCHERS.includes(a.st.role)) return s;
      if (!searchOk(a.name, a.query, a.tags, a.stage)) return s;
      if (savedFor(s.candTagLog, a.st).length >= SEARCHES_PER_VIEWER) {
        return s;
      }
      const tags = a.tags.map(cleanTag).filter((t, i, all) =>
        all.findIndex((x) => keyOf(x) === keyOf(t)) === i);
      return put({ ...base, kind: "search-save", name: cleanTag(a.name),
        query: cleanTag(a.query), tags, stage: a.stage });
    }
    case "candtag-search-delete": {
      if (!SEARCHERS.includes(a.st.role)) return s;
      const mine = savedFor(s.candTagLog, a.st).some((x) =>
        x.id === a.saveId);
      if (!mine) return s;
      return put({ ...base, kind: "search-delete", saveId: a.saveId });
    }
    case "candtag-undo": {
      if (undoable(s.candTagLog, a.id, a.st) === null) return s;
      return { ...s, candTagLog: s.candTagLog.map((x) => x.id === a.id
        ? { ...x, undone: true } : x) };
    }
  }
}
