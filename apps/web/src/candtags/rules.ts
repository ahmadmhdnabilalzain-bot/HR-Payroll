/**
 * The rules of a candidate tag and of a saved search, in one place. The
 * screens check them before they act and the reducer checks them again,
 * so a refused step never reaches the log. Pure.
 */
export const TAG_MIN = 2;
export const TAG_MAX = 24;
export const TAGS_PER_CANDIDATE = 10;
export const SEARCHES_PER_VIEWER = 20;
export const SEARCH_NAME_MIN = 2;
export const SEARCH_NAME_MAX = 40;
export const SEARCH_TEXT_MAX = 60;

/** The stages a candidate can be in, for the stage filter. */
export const STAGES = ["applied", "screening", "interview", "offer",
  "hired", "rejected", "withdrawn"] as const;

/** A tag as the company keeps it: trimmed, inner spaces made one. */
export const cleanTag = (raw: string): string =>
  raw.trim().replace(/\s+/g, " ");

/** The key two tags share when they differ only in case. */
export const keyOf = (tag: string): string => cleanTag(tag).toLowerCase();

/** Characters, not bytes: an Arabic letter counts as one. */
const chars = (s: string): number => [...s].length;

export type TagProblem = "length" | "duplicate" | "max";

/** Why `raw` cannot be added to a candidate who has `current`, or null. */
export function tagProblem(raw: string, current: readonly string[]):
  TagProblem | null {
  const tag = cleanTag(raw);
  if (chars(tag) < TAG_MIN || chars(tag) > TAG_MAX) return "length";
  if (current.some((x) => keyOf(x) === keyOf(tag))) return "duplicate";
  if (current.length >= TAGS_PER_CANDIDATE) return "max";
  return null;
}

export const searchNameOk = (name: string): boolean =>
  chars(cleanTag(name)) >= SEARCH_NAME_MIN &&
  chars(cleanTag(name)) <= SEARCH_NAME_MAX;

/** A saved search: a name, at least one condition, and sane limits. */
export function searchOk(name: string, query: string, tags: readonly string[],
  stage: string): boolean {
  if (!searchNameOk(name)) return false;
  if (chars(cleanTag(query)) > SEARCH_TEXT_MAX) return false;
  if (tags.length > TAGS_PER_CANDIDATE) return false;
  if (tags.some((t) => chars(cleanTag(t)) < TAG_MIN ||
    chars(cleanTag(t)) > TAG_MAX)) return false;
  if (stage !== "" && !(STAGES as readonly string[]).includes(stage)) {
    return false;
  }
  return cleanTag(query) !== "" || tags.length > 0 || stage !== "";
}
