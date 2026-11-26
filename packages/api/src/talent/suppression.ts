/** A group of survey responses (a team at response time). */
export interface Group {
  key: string;
  name: string;
  count: number;
}

const byCount = (a: Group, b: Group) => a.count - b.count ||
  (a.name < b.name ? -1 : a.name > b.name ? 1 : 0) ||
  (a.key < b.key ? -1 : a.key > b.key ? 1 : 0);
const byName = (a: Group, b: Group) =>
  (a.name < b.name ? -1 : a.name > b.name ? 1 : 0) ||
  (a.key < b.key ? -1 : a.key > b.key ? 1 : 0);

/**
 * Small-group suppression with a complementary rule. Groups below
 * `min` are folded into one "Other teams" row; while that row is still
 * below `min`, the smallest shown group joins it. If it never reaches
 * `min`, all of its groups are hidden. Every row shown then has at
 * least `min` responses and the rows add up to the total whenever the
 * total is shown, so no hidden group can be rebuilt by subtraction.
 * Pure; returns keys (each list in name order).
 */
export function suppressGroups(groups: Group[], min: number)
  : { shown: string[]; other: string[] | null; hidden: string[] } {
  const live = groups.filter((g) => g.count > 0);
  const shown = live.filter((g) => g.count >= min).sort(byCount);
  const other = live.filter((g) => g.count < min);
  if (other.length === 0) {
    return { shown: shown.sort(byName).map((g) => g.key), other: null,
      hidden: [] };
  }
  const sum = () => other.reduce((a, g) => a + g.count, 0);
  while (sum() < min && shown.length > 0) other.push(shown.shift()!);
  const keys = (gs: Group[]) => [...gs].sort(byName).map((g) => g.key);
  if (sum() >= min) {
    return { shown: keys(shown), other: keys(other), hidden: [] };
  }
  return { shown: keys(shown), other: null, hidden: keys(other) };
}
