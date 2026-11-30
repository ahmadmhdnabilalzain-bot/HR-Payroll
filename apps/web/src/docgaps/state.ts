import {
  isHeldKind,
  remindable,
  sameScope,
  STARTER_KINDS,
  type DocRule,
  type HeldKind,
  type Reminder,
  type Scope,
  type Waiver,
} from "./rules";

/**
 * Missing mandatory documents (DOC-022): one slice. Default: no rules,
 * so nothing is flagged until HR defines them. A rule is never
 * overwritten: an edit keeps the earlier version in its history. Every
 * action carries its own date and author; nothing reads a clock.
 */
export interface DocGapsSlice {
  dgRules: DocRule[];
  dgReminders: Reminder[];
  dgWaivers: Waiver[];
  dgSeq: number;
}

export type DocGapsAction =
  | { type: "dg-starter"; on: string; by: string }
  | { type: "dg-rule-add"; kind: HeldKind; scope: Scope; from: string;
    on: string; by: string }
  | { type: "dg-rule-edit"; id: string; kind: HeldKind; scope: Scope;
    from: string; on: string; by: string }
  | { type: "dg-rule-active"; id: string; active: boolean; on: string;
    by: string }
  | { type: "dg-remind"; items: { employeeId: string; kind: HeldKind }[];
    on: string; by: string }
  | { type: "dg-waive"; employeeId: string; kind: HeldKind;
    reason: string; on: string; by: string }
  | { type: "dg-unwaive"; id: string; on: string; by: string };

export const DOCGAPS_INITIAL: DocGapsSlice = { dgRules: [],
  dgReminders: [], dgWaivers: [], dgSeq: 1 };

const blank = (x: string): boolean => x.trim() === "";
const ISO = /^\d{4}-\d{2}-\d{2}$/;

const validScope = (s: Scope): boolean => s.by === "all" ||
  (s.by === "grade" && Number.isInteger(s.grade) && s.grade > 0) ||
  (s.by === "role" && !blank(s.role));

const clean = (s: Scope): Scope => s.by === "role"
  ? { by: "role", role: s.role.trim() } : s;

const valid = (kind: string, scope: Scope, from: string): boolean =>
  isHeldKind(kind) && validScope(scope) && ISO.test(from);

const snap = (r: DocRule) => ({ version: r.version, kind: r.kind,
  scope: r.scope, from: r.from, active: r.active, on: r.on, by: r.by });

const newRule = (id: string, kind: HeldKind, scope: Scope, from: string,
  on: string, by: string): DocRule => ({ id, version: 1, kind,
  scope: clean(scope), from, active: true, on, by, history: [] });

const change = (s: DocGapsSlice, id: string,
  fn: (r: DocRule) => DocRule | null): DocGapsSlice => {
  const r = s.dgRules.find((x) => x.id === id);
  if (r === undefined) return s;
  const next = fn(r);
  if (next === null) return s;
  return { ...s, dgRules: s.dgRules.map((x) => x.id === id ? next : x) };
};

export function reduceDocGaps<S extends DocGapsSlice>(s: S,
  a: DocGapsAction): S {
  switch (a.type) {
    case "dg-starter": {
      const add = STARTER_KINDS.filter((k) => !s.dgRules.some((r) =>
        r.active && r.kind === k && r.scope.by === "all"));
      if (add.length === 0) return s;
      const rules = add.map((k, i) => newRule(`dgr-${s.dgSeq + i}`, k,
        { by: "all" }, a.on, a.on, a.by));
      return { ...s, dgSeq: s.dgSeq + add.length,
        dgRules: [...s.dgRules, ...rules] };
    }
    case "dg-rule-add": {
      if (!valid(a.kind, a.scope, a.from)) return s;
      // The same kind for the same people twice is one rule.
      if (s.dgRules.some((r) => r.active && r.kind === a.kind &&
        sameScope(r.scope, a.scope))) return s;
      return { ...s, dgSeq: s.dgSeq + 1, dgRules: [...s.dgRules,
        newRule(`dgr-${s.dgSeq}`, a.kind, a.scope, a.from, a.on, a.by)] };
    }
    case "dg-rule-edit":
      return change(s, a.id, (r) => {
        if (!valid(a.kind, a.scope, a.from)) return null;
        if (r.kind === a.kind && sameScope(r.scope, a.scope) &&
          r.from === a.from) return null;
        return { ...r, version: r.version + 1, kind: a.kind,
          scope: clean(a.scope), from: a.from, on: a.on, by: a.by,
          history: [...r.history, snap(r)] };
      }) as S;
    case "dg-rule-active":
      return change(s, a.id, (r) => r.active === a.active ? null
        : { ...r, version: r.version + 1, active: a.active, on: a.on,
          by: a.by, history: [...r.history, snap(r)] }) as S;
    case "dg-remind": {
      const ok = remindable(s.dgReminders, a.items, a.on);
      if (ok.length === 0) return s;
      const log = ok.map((i, n) => ({ id: `dgm-${s.dgSeq + n}`,
        employeeId: i.employeeId, kind: i.kind, on: a.on, by: a.by }));
      return { ...s, dgSeq: s.dgSeq + ok.length,
        dgReminders: [...s.dgReminders, ...log] };
    }
    case "dg-waive": {
      if (blank(a.reason) || !isHeldKind(a.kind)) return s;
      if (s.dgWaivers.some((w) => w.employeeId === a.employeeId &&
        w.kind === a.kind && w.takenBackOn === null)) return s;
      return { ...s, dgSeq: s.dgSeq + 1, dgWaivers: [...s.dgWaivers,
        { id: `dgw-${s.dgSeq}`, employeeId: a.employeeId, kind: a.kind,
          reason: a.reason.trim(), on: a.on, by: a.by, takenBackOn: null,
          takenBackBy: null }] };
    }
    case "dg-unwaive": {
      const w = s.dgWaivers.find((x) => x.id === a.id);
      if (w === undefined || w.takenBackOn !== null) return s;
      return { ...s, dgWaivers: s.dgWaivers.map((x) => x.id === a.id
        ? { ...x, takenBackOn: a.on, takenBackBy: a.by } : x) };
    }
  }
}
