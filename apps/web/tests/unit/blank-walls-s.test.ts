import { describe, expect, it } from "vitest";
import { WORDS as EXP } from "../../src/exppolicy/words";
import { WORDS_VIEWS } from "../../src/insights/words-views";
import { WORDS as PHOTO } from "../../src/photo-privacy/words";
import { WORDS as SCHED } from "../../src/schedule/words";

const BAD = /^(no |nothing|none\b|there (is|are) no|you have no)/i;
const holes = (s: string): string[] => (s.match(/\{\w+\}/g) ?? []).sort();

const TITLES: [string, readonly [string, string]][] = [
  ["exp br.gTitle", EXP["br.gTitle"]], ["exp br.gMine", EXP["br.gMine"]],
  ["photo none", PHOTO["none"]], ["sched list", SCHED["list.none"]],
  ["sched log", SCHED["log.none"]], ["views", WORDS_VIEWS["v.none"]],
  ["views shared", WORDS_VIEWS["v.noneShared"]]];

describe("guide titles for the empty pages", () => {
  it.each(TITLES)("%s is a plain heading in both languages", (_n, p) => {
    expect(p[0]).not.toMatch(BAD);
    expect(p[1].length).toBeGreaterThan(0);
    expect(holes(p[0])).toEqual(holes(p[1]));
  });
});
