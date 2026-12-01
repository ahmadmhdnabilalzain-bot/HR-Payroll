import type { DemoData } from "../demo/data/types";
import type { DemoState } from "../demo/state";
import { rightsFor } from "../recruiting/access";
import { candViews, type CandView } from "../recruiting/log";
import { tagsOf, type TagEntry } from "./entries";
import { cleanTag, keyOf } from "./rules";

/** The candidates the viewer may open, with their tags read from the
 * log. Pure. */
export function seenCandidates(d: DemoData, s: DemoState): CandView[] {
  return candViews(d, s).filter((c) => rightsFor(d, s, c).open);
}

export interface TagCount { key: string; tag: string; n: number }

/** Each tag in use among `cands`, with how many of them carry it. The
 * tag's text is the one first added; the list is by count, then name. */
export function tagCounts(log: readonly TagEntry[], cands: readonly CandView[])
  : TagCount[] {
  const seen = new Map<string, TagCount>();
  for (const c of cands) {
    for (const tag of tagsOf(log, c.id)) {
      const key = keyOf(tag);
      const hit = seen.get(key);
      if (hit === undefined) seen.set(key, { key, tag, n: 1 });
      else hit.n += 1;
    }
  }
  return [...seen.values()].sort((a, b) => b.n - a.n ||
    a.tag.localeCompare(b.tag));
}

export interface Filter {
  /** Matched against the name and every tag, ignoring case. */
  text: string;
  /** Tag keys: a candidate must carry every one. */
  tagKeys: readonly string[];
  /** A stage name, or "" for any stage. */
  stage: string;
}

/** The candidates that pass the filter, in the order given. */
export function filterCands(cands: readonly CandView[],
  log: readonly TagEntry[], f: Filter): CandView[] {
  const text = cleanTag(f.text).toLowerCase();
  return cands.filter((c) => {
    if (f.stage !== "" && c.stageNow !== f.stage) return false;
    const keys = tagsOf(log, c.id).map(keyOf);
    if (!f.tagKeys.every((k) => keys.includes(k))) return false;
    if (text === "") return true;
    return c.name.toLowerCase().includes(text) ||
      keys.some((k) => k.includes(text));
  });
}
