import {
  count,
  type Explanation,
} from "../components/explain";
import type { T } from "../i18n/t";
import type { DayMark } from "@payroll/time-client/streaks";
import { streakOf } from "@payroll/time-client/streaks";

const RULE = (t: T) => [{ text: t("streaks.exRule"),
  status: "convention" as const, statusLabel: null,
  citation: t("streaks.exCitation") }];

/**
 * Why this streak is this long: the working days counted, less those up
 * to the last day that was not on time, is the streak. A count working
 * that adds up (the explain panel's sum check), in the reader's words.
 */
export function currentExplain(id: string, name: string,
  marks: readonly DayMark[], t: T): Explanation {
  const { current, working } = streakOf(marks);
  const before = working - current;
  return {
    id: `streaks:current:${id}`,
    title: t("streaks.exStreakTitle"),
    subject: t("streaks.exSubject", { name }),
    summary: t("streaks.exStreakSummary"),
    result: { label: t("streaks.exCurrent"), value: count(current,
      String(current)) },
    inputs: [{ label: t("streaks.exWorking"), value: count(working,
      String(working)), from: t("streaks.exScope") }],
    rules: RULE(t),
    steps: [
      { text: t("streaks.exWorking"), value: count(working,
        String(working)), op: "add" },
      { text: t("streaks.exBeforeMiss"), value: count(before,
        String(before)), op: "less" },
      { text: t("streaks.exCurrent"), value: count(current,
        String(current)), op: "total" },
    ],
    notComputed: [t("streaks.exNotComputed")],
    scope: t("streaks.exScope"),
  };
}

/** Why this is the best run: the longest run in the same marks. */
export function bestExplain(id: string, name: string,
  marks: readonly DayMark[], t: T): Explanation {
  const { best, working } = streakOf(marks);
  return {
    id: `streaks:best:${id}`,
    title: t("streaks.exBestTitle"),
    subject: t("streaks.exSubject", { name }),
    summary: t("streaks.exBestSummary"),
    result: { label: t("streaks.exBest"), value: count(best,
      String(best)) },
    inputs: [{ label: t("streaks.exWorking"), value: count(working,
      String(working)), from: t("streaks.exScope") }],
    rules: RULE(t),
    steps: [{ text: t("streaks.exBest"), value: count(best,
      String(best)) }],
    notComputed: [t("streaks.exNotComputed")],
    scope: t("streaks.exScope"),
  };
}

/**
 * Why this is the place: one more than the people on the list with a
 * longer streak. The rule shows who is on the list at all.
 */
export function placeExplain(id: string, name: string, ahead: number,
  place: number, t: T): Explanation {
  return {
    id: `streaks:place:${id}`,
    title: t("streaks.exRankTitle"),
    subject: t("streaks.exSubject", { name }),
    summary: t("streaks.exRankSummary"),
    result: { label: t("streaks.exPlace"), value: count(place,
      String(place)) },
    inputs: [{ label: t("streaks.exAhead"), value: count(ahead,
      String(ahead)), from: t("streaks.exScope") }],
    rules: [{ text: t("streaks.exRankRule"), status: "convention",
      statusLabel: null, citation: t("streaks.exCitation") }],
    steps: [
      { text: t("streaks.exAhead"), value: count(ahead, String(ahead)),
        op: "add" },
      { text: t("streaks.exYou"), value: count(1, "1"), op: "add" },
      { text: t("streaks.exPlace"), value: count(place, String(place)),
        op: "total" },
    ],
    notComputed: [t("streaks.exNotComputed")],
    scope: t("streaks.exScope"),
  };
}
