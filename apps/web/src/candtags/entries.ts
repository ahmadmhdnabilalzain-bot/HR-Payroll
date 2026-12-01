import type { Role } from "../demo/state";
import { keyOf } from "./rules";

/**
 * The candidate-tag log: one append-only list of entries. A step is
 * never deleted; an undo marks its entry `undone`, and the folds below
 * read only what is still in force. Every entry names who, their role
 * and the demo's date.
 */
export interface Stamp { by: string; role: Role; at: string }

interface Base extends Stamp { id: number; undone: boolean }

export interface TagChange extends Base {
  kind: "tag-add" | "tag-remove";
  candId: string;
  tag: string;
}

export interface SearchSave extends Base {
  kind: "search-save";
  name: string;
  query: string;
  tags: string[];
  stage: string;
}

export interface SearchDelete extends Base {
  kind: "search-delete";
  saveId: number;
}

export type TagEntry = TagChange | SearchSave | SearchDelete;

/** Tags a candidate has now, in the order they were first added. */
export function tagsOf(log: readonly TagEntry[], candId: string): string[] {
  let out: string[] = [];
  for (const e of log) {
    if (e.undone || e.kind === "search-save" ||
      e.kind === "search-delete") continue;
    if (e.candId !== candId) continue;
    const k = keyOf(e.tag);
    if (e.kind === "tag-add") {
      if (!out.some((x) => keyOf(x) === k)) out = [...out, e.tag];
    } else {
      out = out.filter((x) => keyOf(x) !== k);
    }
  }
  return out;
}

/** The viewer's saved searches still in force, oldest first. A search
 * belongs to one person in one role. */
export function savedFor(log: readonly TagEntry[], who: Stamp):
  SearchSave[] {
  const gone = new Set(log.flatMap((e) => !e.undone &&
    e.kind === "search-delete" ? [e.saveId] : []));
  return log.flatMap((e): SearchSave[] => e.kind === "search-save" &&
    !e.undone && e.by === who.by && e.role === who.role &&
    !gone.has(e.id) ? [e] : []);
}

/** The subject an entry is about: one candidate's one tag, or one
 * saved search (a save and its delete share it). */
export function subjectOf(e: TagEntry): string {
  if (e.kind === "search-save") return `search:${e.id}`;
  if (e.kind === "search-delete") return `search:${e.saveId}`;
  return `tag:${e.candId}:${keyOf(e.tag)}`;
}

/** The entry an undo by this person may take back: their own, not
 * already taken back, and the latest live step on its subject. */
export function undoable(log: readonly TagEntry[], id: number,
  who: Stamp): TagEntry | null {
  const target = log.find((e) => e.id === id);
  if (target === undefined || target.undone) return null;
  if (target.by !== who.by || target.role !== who.role) return null;
  const subject = subjectOf(target);
  const latest = [...log].reverse().find((e) => !e.undone &&
    subjectOf(e) === subject);
  return latest?.id === target.id ? target : null;
}
