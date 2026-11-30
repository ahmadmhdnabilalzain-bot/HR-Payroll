import type { DemoData } from "../demo/data/types";
import type { DemoState } from "../demo/state";
import { candViews } from "../recruiting/log";
import { reqViews, type ReqView } from "../recruiting/reqs";
import { isListed, type Alumnus } from "../intel/people/data";
import type { Candidate } from "./match";

/**
 * Who the match looks at. The talent pool: people who agreed to be
 * kept, whose keep-until date has not passed, and who are not already
 * on this requisition. Alumni: former employees who agreed at exit to
 * hear about openings and have not withdrawn. Nobody else is read.
 */
export function poolPeople(d: DemoData, s: DemoState, req: ReqView)
  : Candidate[] {
  const all = candViews(d, s);
  const reqs = reqViews(d, s);
  const on = new Set(all.filter((c) => c.requisitionId === req.key)
    .map((c) => c.name));
  return all.filter((c) => c.poolNow && c.keepUntilIso >= d.hiring.asOf &&
    !on.has(c.name)).flatMap((c): Candidate[] => {
    const last = reqs.find((r) => r.key === c.requisitionId);
    return last === undefined ? [] : [{ source: "pool", id: c.id,
      name: c.name, jobKey: last.jobKey, departmentId: last.departmentId,
      roleText: last.title }];
  });
}

export const alumniPeople = (alumni: readonly Alumnus[]): Candidate[] =>
  alumni.filter(isListed).map((a): Candidate => ({ source: "alumni",
    id: a.id, name: a.name, jobKey: a.lastJobKey,
    departmentId: a.departmentId, roleText: a.lastJobText }));

/** Why this person may be written to: the consent on record. */
export const keepUntilOf = (d: DemoData, s: DemoState, id: string)
  : string | null => candViews(d, s).find((c) => c.id === id)
  ?.keepUntilIso ?? null;
