import type { FeedbackEntry } from "../feedback/state";
import type { Pair } from "../switches/words";
import type { ValueDef } from "./state";

/** The feedback fields the report reads: the recipient, the date and the
 * values named. The rest of the entry is not read here. */
export type ReadFeedback = Pick<FeedbackEntry,
  "toId" | "on" | "valueIds" | "visibility">;

/** What the selectors read from the state. `perfFeedback` is optional
 * so a state without the feedback slice still works (no entries). */
export interface ValuesRead {
  perfValues: readonly ValueDef[];
  perfFeedback?: readonly ReadFeedback[];
}

export interface ValueOption {
  id: string;
  name: Pair;
}

export interface ValueTeamCount {
  managerId: string;
  count: number;
}

export interface ValueReportRow {
  valueId: string;
  count: number;
  byTeam: ValueTeamCount[];
}

/** The values a feedback, recognition or appraisal form can offer. */
export function valueOptions(state: Pick<ValuesRead, "perfValues">)
  : ValueOption[] {
  return state.perfValues.map((v) => ({ id: v.id, name: v.name }));
}

/**
 * One row per value: every defined value (in its order), then any id
 * that feedback in the period names but no longer defined (a removed
 * value, shown as removed by the screen). An entry counts once for each
 * value it names, if its date is from `fromIso` to `toIso` (both ISO
 * dates, inclusive). `byTeam` groups counted entries by the recipient's
 * line manager; an entry whose recipient has none counts in `count`
 * only. `inScope` limits the entries (a manager sees their own team;
 * HR and the General manager see all, which is the default).
 */
export function valueReport(state: ValuesRead, fromIso: string,
  toIso: string, managerOf: (employeeId: string) => string | null,
  inScope: (employeeId: string) => boolean = () => true)
  : ValueReportRow[] {
  // Private entries are seen only by their giver and recipient, so
  // they never count here: HR and managers see manager-visible entries.
  const entries = (state.perfFeedback ?? []).filter((f) =>
    f.visibility !== "private" && f.on >= fromIso && f.on <= toIso &&
    inScope(f.toId));
  const ids: string[] = state.perfValues.map((v) => v.id);
  for (const f of entries) {
    for (const id of f.valueIds) if (!ids.includes(id)) ids.push(id);
  }
  return ids.map((valueId) => {
    const hits = entries.filter((f) => f.valueIds.includes(valueId));
    const teams = new Map<string, number>();
    for (const f of hits) {
      const m = managerOf(f.toId);
      if (m === null) continue;
      teams.set(m, (teams.get(m) ?? 0) + 1);
    }
    const byTeam = [...teams].map(([managerId, count]) =>
      ({ managerId, count }))
      .sort((x, y) => y.count - x.count ||
        x.managerId.localeCompare(y.managerId));
    return { valueId, count: hits.length, byTeam };
  });
}
