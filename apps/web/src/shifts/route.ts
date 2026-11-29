import { hrefOf } from "../demo/route";
import type { DemoData } from "../demo/data/types";
import type { Scope } from "./model";

/**
 * `#/time-off/shifts[/<tab>[/<branch>[/<monday>]]]`: the tab, the
 * branch and the week are in the link, so any view can be shared and
 * the back button works. The employee's own page is `#/me/shifts`.
 */
export const TABS = [["roster", "Roster"], ["coverage", "Coverage"],
  ["open", "Open shifts and swaps"], ["patterns", "Patterns and rules"],
  ["pay", "Branch pay"], ["reports", "Reports"]] as const;

export type Tab = (typeof TABS)[number][0];

export const isTab = (x: string | undefined): x is Tab =>
  TABS.some(([id]) => id === x);

export interface Where { tab: Tab; branchId: string; monday: string }

export const shiftsHref = (tab: Tab, branchId?: string, monday?: string):
  string => hrefOf("time-off", "shifts", tab, ...(branchId === undefined
  ? [] : monday === undefined ? [branchId] : [branchId, monday]));

/** The tab, a branch this person may see, and a Monday in the roster. */
export function parseWhere(rest: readonly string[], d: DemoData,
  scope: Scope): Where {
  const tab = isTab(rest[1]) ? rest[1] : "roster";
  const asked = rest[2];
  const branchId = scope.branchIds.includes(asked ?? "") ? asked!
    : scope.branchIds[0] ?? "hq";
  const mondays = d.shifts.lib.datesOf(d.shifts.from, d.shifts.weeks)
    .filter((x) => d.shifts.lib.dow(x) === 0);
  const monday = mondays.includes(rest[3] ?? "") ? rest[3]! : mondays[0]!;
  return { tab, branchId, monday };
}

export const nextMonday = (d: DemoData, monday: string, by: 1 | -1):
  string | null => {
  const all = d.shifts.lib.datesOf(d.shifts.from, d.shifts.weeks)
    .filter((x) => d.shifts.lib.dow(x) === 0);
  return all[all.indexOf(monday) + by] ?? null;
};
