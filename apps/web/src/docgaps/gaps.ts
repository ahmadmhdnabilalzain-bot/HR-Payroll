import type { DemoData } from "../demo/data/types";
import type { DemoState } from "../demo/state";
import { feedOf, resolveDoc } from "../docs/catalogue";
import { FILES_TYPE } from "../docs/kinds";
import type { DocKind } from "../docs/types";
import {
  evaluate,
  filterGaps,
  summarise,
  type Evaluation,
  type Filter,
  type Gap,
  type HeldKind,
  type PersonLite,
  type RuleSummary,
} from "./rules";

/**
 * The seam to the documents module: which documents each person
 * holds, read only through its exported functions. A person holds a
 * kind when the catalogue resolves it for them, or a version of it
 * was added in the app. Everything else is plain rules (rules.ts).
 */
export const PERSON_KINDS: readonly HeldKind[] = ["contract",
  "certificate", "photo", "payslip"];

/** People the rules cover: on the roster and already joined. */
export function peopleOf(d: DemoData): PersonLite[] {
  const today = d.people.asOf;
  return d.people.people().filter((p) => p.status !== "left" &&
    p.joinedOn <= today).map((p) => ({ id: p.id,
    departmentId: p.departmentId, grade: p.grade, role: p.role.en,
    joinedOn: p.joinedOn }));
}

/** Does this person hold a document of this kind? */
export function holds(d: DemoData, s: DemoState, id: string,
  kind: HeldKind): boolean {
  const docKind: DocKind = kind;
  const type = FILES_TYPE[docKind];
  if (s.docAdded.some((x) => x.docId.startsWith(`${kind}/`) &&
    x.docId.endsWith(`/${id}`))) return true;
  if (PERSON_KINDS.includes(kind)) {
    return resolveDoc({ d, s }, docKind, id) !== null;
  }
  if (type !== undefined && s.uploads.some((u) => u.employeeId === id &&
    u.docType === type)) return true;
  return feedOf(d).some((r) => r.employeeId === id && r.kind === kind);
}

export interface Read {
  today: string;
  people: PersonLite[];
  held: (id: string, kind: HeldKind) => boolean;
  ev: Evaluation;
  summary: RuleSummary[];
}

/** Everything the pages need, worked out once from the state. */
export function readGaps(d: DemoData, s: DemoState): Read {
  const today = d.people.asOf;
  const people = peopleOf(d);
  const cache = new Map<string, boolean>();
  const held = (id: string, kind: HeldKind): boolean => {
    const k = `${id}|${kind}`;
    const hit = cache.get(k);
    if (hit !== undefined) return hit;
    const v = holds(d, s, id, kind);
    cache.set(k, v);
    return v;
  };
  const ev = evaluate(people, s.dgRules, held, s.dgWaivers, today);
  return { today, people, held, ev,
    summary: summarise(people, s.dgRules, held, s.dgWaivers, today) };
}

export const listed = (r: Read, f: Filter): Gap[] =>
  filterGaps(r.ev.gaps, r.people, f);

/** Per kind: how many of these gaps. */
export function countByKind(gaps: readonly Gap[]):
  Map<HeldKind, number> {
  const m = new Map<HeldKind, number>();
  for (const g of gaps) m.set(g.kind, (m.get(g.kind) ?? 0) + 1);
  return m;
}
