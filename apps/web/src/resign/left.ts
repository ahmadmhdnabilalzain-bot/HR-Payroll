import { endingChain, progressOf, type ResignMark, type Step }
  from "./flow";
import type { NoticeChange, Resignation } from "./state";

/**
 * Who has left: a resignation (or an ending HR recorded) that is on
 * record, whose last working day, with any agreed change, is today or
 * before it by the demo's clock. Pure and derived, nothing stored, so
 * an undo of the acceptance or of an agreed notice brings the person
 * back. Read by the people overlay (`demo/people-overlay.ts`).
 */
export interface LeftSource {
  resignations?: readonly Resignation[];
  resignMarks?: readonly ResignMark[];
  resignChanges?: readonly NoticeChange[];
  newEndings?: readonly { id: string; employeeId: string;
    lastDay: string; checkerId: string }[];
}

export function leftBy(s: LeftSource, asOf: string, gmId: string):
  Map<string, string> {
  const marks = s.resignMarks ?? [];
  const changes = s.resignChanges ?? [];
  const out = new Map<string, string>();
  const lastDayOf = (id: string, day: string): string =>
    [...changes].reverse().find((c) => c.target === id)?.lastDay ?? day;
  const check = (id: string, who: string, day: string,
    chain: readonly Step[]): void => {
    const last = lastDayOf(id, day);
    if (last <= asOf && progressOf(chain, marks, id).phase ===
      "accepted") out.set(who, last);
  };
  for (const r of s.resignations ?? []) {
    check(r.id, r.employeeId, r.lastDay, r.chain);
  }
  for (const e of s.newEndings ?? []) {
    check(e.id, e.employeeId, e.lastDay, endingChain(e.checkerId || gmId));
  }
  return out;
}
