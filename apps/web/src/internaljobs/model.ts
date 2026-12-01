import type { Person } from "../demo/data/people-types";
import type { DemoData } from "../demo/data/types";
import type { DemoState } from "../demo/state";
import { reqViews } from "../recruiting/reqs";
import { isCurrent } from "./access";
import { settingNow } from "./log";
import type { InternalRequest } from "./state";
import { closesOn, internalFirst } from "./window";

/**
 * The positions the board shows: the open requests, each with its
 * internal window worked out from the company's setting and the demo's
 * date. Pure apart from reading the data.
 */
export interface PositionView {
  key: string;
  title: string;
  place: string;
  department: string;
  grade: number;
  headcount: number;
  managerId: string;
  managerName: string;
  signedOffIso: string | null;
  /** The day the internal window closes, or null. */
  closesOn: string | null;
  /** True while only current staff may see it (before the close). */
  internal: boolean;
}

export function positionsFor(d: DemoData, s: DemoState): PositionView[] {
  const days = settingNow(s, "windowDays");
  const asOf = d.hiring.asOf;
  return reqViews(d, s).filter((r) => r.status === "open").map((r) => {
    const closes = closesOn(r.signedOffIso, days,
      (iso, n) => d.hiring.addDays(iso, n));
    return { key: r.key, title: r.title, place: r.place,
      department: r.departmentText, grade: r.grade,
      headcount: r.headcount, managerId: r.hiringManagerId,
      managerName: r.hiringManagerName, signedOffIso: r.signedOffIso,
      closesOn: closes, internal: internalFirst(asOf, closes) };
  });
}

export const positionFor = (d: DemoData, s: DemoState, key: string)
  : PositionView | null => positionsFor(d, s).find((p) => p.key === key)
  ?? null;

/**
 * The interest request for a current employee: the name and the work
 * email, and the short note they typed. Nothing else of the record is
 * read, so nothing else can reach the candidate. Null for anyone who is
 * not current staff.
 */
export function applyRequest(p: Person | null, reqKey: string,
  note: string): InternalRequest | null {
  if (p === null || !isCurrent(p)) return null;
  return { kind: "interest", reqKey, employeeId: p.id,
    name: p.name.en, email: p.email, note };
}
