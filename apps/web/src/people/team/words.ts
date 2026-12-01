/**
 * The words of Team and Growth that stay English-only. The org chart,
 * positions, sites, cost centres and overview read their text from the
 * `team` catalogue (src/i18n/en/team.ts), so Arabic shows there.
 */
export const W = {
  team: "Team",
  growth: "Growth",
};

/** Fill {name} style holes. */
export function fill(text: string, vars: Record<string, string | number>)
  : string {
  return text.replace(/\{(\w+)\}/g, (all, k: string) =>
    vars[k] === undefined ? all : String(vars[k]));
}
