import {
  backdatedBy,
  isLargeManual,
  isRoundAmount,
  lacksNarration,
  postedAfterPeriodEnd,
  preparerKey,
  rarePreparers,
  restDayReasons,
} from "./rules";
import type { JetConfig, JetEntry, JetFinding, JetTest } from "./types";

type Found = { code: string; params: Record<string, string> } | null;
type Rule = (e: JetEntry, c: JetConfig, rare: ReadonlyMap<string, number>)
  => Found | Found[];

const hit = (code: string, params: Record<string, string> = {}): Found =>
  ({ code, params });

/** Tests that only make sense for journals a person typed in. */
const MANUAL_ONLY: ReadonlySet<JetTest> = new Set<JetTest>([
  "LARGE_MANUAL", "RARE_PREPARER", "ROUND_AMOUNT", "NO_NARRATION",
  "BACKDATED"]);

const RULES: ReadonlyArray<[JetTest, Rule]> = [
  ["LARGE_MANUAL", (e, c) => isLargeManual(e, c.largeManualThreshold)
    ? hit("LARGE_MANUAL", { total: e.total.toString() }) : null],
  ["POSTED_AFTER_PERIOD_END", (e, c) => {
    const late = postedAfterPeriodEnd(e, c.yearEnd, c.graceDays);
    if (late === null) return null;
    return late.code === "POSTED_AFTER_YEAR_END" ? hit(late.code)
      : hit(late.code, { days: String(late.days) });
  }],
  ["REST_DAY", (e, c) => restDayReasons(e, c.weekendDays, c.holidays)
    .map((r) => hit(r.code, r.name === undefined ? {} : { name: r.name }))],
  ["RARE_PREPARER", (e, _c, rare) => rare.has(preparerKey(e))
    ? hit("RARE_PREPARER", { user: preparerKey(e),
      entries: String(rare.get(preparerKey(e))) }) : null],
  ["ROUND_AMOUNT", (e, c) => isRoundAmount(e.total, c.roundMultiple,
    c.roundMinimum) ? hit("ROUND_AMOUNT", { total: e.total.toString() })
    : null],
  ["NO_NARRATION", (e, c) => lacksNarration(e.memo, c.genericNarrations,
    c.minNarrationLength) ? hit("NO_NARRATION") : null],
  ["BACKDATED", (e, c) => {
    const gap = backdatedBy(e, c.backdateDays, c.utcOffsetHours);
    return gap === null ? null : hit("BACKDATED", { days: String(gap) });
  }],
];

/**
 * Runs every test over the population, in entry order then test order.
 * Read-only: it selects entries for review and changes nothing.
 */
export function runJetTests(entries: readonly JetEntry[], c: JetConfig)
  : JetFinding[] {
  const rare = rarePreparers(entries, c.rareMax);
  const out: JetFinding[] = [];
  for (const e of entries) {
    for (const [test, rule] of RULES) {
      if (MANUAL_ONLY.has(test) && !e.manual) continue;
      const res = rule(e, c, rare);
      for (const f of Array.isArray(res) ? res : [res]) {
        if (f !== null) out.push({ journalId: e.journalId, number: e.number,
          test, code: f.code, params: f.params });
      }
    }
  }
  return out;
}
