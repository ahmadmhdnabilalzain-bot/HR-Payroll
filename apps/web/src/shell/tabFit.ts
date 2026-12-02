/**
 * Which group tabs show on one row and which fold into "More".
 *
 * Pure arithmetic over measured widths, so the rule is unit-tested
 * without a browser: GroupTabs measures every tab once (a hidden copy
 * of the row) and asks this for the split at the row's current width.
 *
 * - One row: when every tab fits, all show and "More" is not drawn.
 * - Otherwise the longest leading run that fits beside "More" shows,
 *   and the current tab always shows, in its own place in the order.
 * - Nothing is dropped: every index is in `shown` or in `hidden`.
 */
export interface TabFit {
  /** Indices (into the tab list) drawn on the row, in tab order. */
  shown: number[];
  /** Indices that sit under "More", in tab order. */
  hidden: number[];
}

/**
 * @param widths  each tab's measured width in px
 * @param at      index of the current tab (-1 when none)
 * @param avail   the width the row may use, in px
 * @param gap     the gap between items, in px
 * @param moreW   the width of the "More" button, in px
 */
export function fitTabs(widths: readonly number[], at: number,
  avail: number, gap: number, moreW: number): TabFit {
  const all = widths.map((_, i) => i);
  const sumOf = (ix: readonly number[]): number =>
    ix.reduce((n, i) => n + (widths[i] ?? 0), 0) +
    gap * Math.max(0, ix.length - 1);
  if (sumOf(all) <= avail) return { shown: all, hidden: [] };
  for (let n = widths.length - 1; n >= 0; n--) {
    const lead = all.slice(0, n);
    const set = at >= 0 && at >= n
      ? [...lead.slice(0, Math.max(0, n - 1)), at]
      : lead;
    const width = sumOf(set) + (set.length > 0 ? gap : 0) + moreW;
    if (width <= avail) return split(set, widths.length);
  }
  // Not even the current tab fits beside "More": it shows alone and the
  // row scrolls sideways inside its own box (the page never does).
  return split(at >= 0 ? [at] : [], widths.length);
}

function split(shown: number[], total: number): TabFit {
  const on = [...new Set(shown)].sort((a, b) => a - b);
  const hidden = Array.from({ length: total }, (_, i) => i)
    .filter((i) => !on.includes(i));
  return { shown: on, hidden };
}
