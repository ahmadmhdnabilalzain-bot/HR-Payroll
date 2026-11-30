import { addDays, daysBetween } from "@payroll/engine";

/**
 * Missing mandatory documents (DOC-022): pure rule evaluation. The
 * company's own rules say which kinds of document a person must hold:
 * for everyone, for one grade or for one job role. Nothing here reads
 * a clock or a screen. With no rules nothing is flagged.
 */
export const HELD_KINDS = ["passport", "residence-visa", "emirates-id",
  "labour-card", "medical-insurance", "contract", "certificate",
  "photo", "payslip"] as const;
export type HeldKind = (typeof HELD_KINDS)[number];

export const isHeldKind = (x: string): x is HeldKind =>
  (HELD_KINDS as readonly string[]).includes(x);

export type Scope =
  | { by: "all" }
  | { by: "grade"; grade: number }
  | { by: "role"; role: string };

export interface RuleVersion { version: number; kind: HeldKind;
  scope: Scope; from: string; active: boolean; on: string; by: string }

export interface DocRule extends RuleVersion {
  id: string;
  /** Earlier versions, oldest first (the rule is never overwritten). */
  history: RuleVersion[];
}

export interface Waiver { id: string; employeeId: string; kind: HeldKind;
  reason: string; on: string; by: string; takenBackOn: string | null;
  takenBackBy: string | null }

export interface Reminder { id: string; employeeId: string;
  kind: HeldKind; on: string; by: string }

/** What the rules need to know about a person. */
export interface PersonLite { id: string; departmentId: string;
  grade: number; role: string; joinedOn: string }

export interface Gap {
  employeeId: string;
  kind: HeldKind;
  /** Every active rule that asks for it, lowest id first. */
  ruleIds: string[];
  /** Since when it has been asked: the latest of the rule's start and
   * the joining day, then the earliest over the rules. */
  since: string;
}

export interface Evaluation {
  /** Missing and not waived. */
  gaps: Gap[];
  /** Missing but waived (HR signed a reason). */
  waived: Gap[];
  /** People and kinds asked for, held or not. */
  asked: number;
}

/** A starting list the client edits: not a statement of any duty. */
export const STARTER_KINDS: readonly HeldKind[] = ["passport",
  "residence-visa", "emirates-id", "contract", "photo"];

export const sameRole = (a: string, b: string): boolean =>
  a.trim().toLowerCase() === b.trim().toLowerCase();

export function inScope(s: Scope, p: PersonLite): boolean {
  switch (s.by) {
    case "all": return true;
    case "grade": return p.grade === s.grade;
    case "role": return sameRole(s.role, p.role);
  }
}

export const sameScope = (a: Scope, b: Scope): boolean =>
  a.by === b.by && (a.by === "all" || (a.by === "grade" && b.by ===
    "grade" && a.grade === b.grade) || (a.by === "role" && b.by ===
    "role" && sameRole(a.role, b.role)));

/** The rule as it stands: the newest version is the rule itself. */
export const activeRules = (rules: readonly DocRule[]): DocRule[] =>
  rules.filter((r) => r.active);

export const asksOf = (r: Pick<DocRule, "from">, p: PersonLite): string =>
  r.from > p.joinedOn ? r.from : p.joinedOn;

const key = (id: string, kind: HeldKind): string => `${id}|${kind}`;

/** The waivers in force (not taken back), keyed person and kind. */
export function waiverSet(ws: readonly Waiver[]): Set<string> {
  return new Set(ws.filter((w) => w.takenBackOn === null)
    .map((w) => key(w.employeeId, w.kind)));
}

/**
 * Who lacks what. `held` says whether a person holds a kind. A rule
 * that has not started yet (`from` after today) asks nothing.
 */
export function evaluate(people: readonly PersonLite[],
  rules: readonly DocRule[], held: (id: string, kind: HeldKind) => boolean,
  waivers: readonly Waiver[], today: string): Evaluation {
  const waived = waiverSet(waivers);
  const live = activeRules(rules).filter((r) => r.from <= today)
    .sort((a, b) => a.id.localeCompare(b.id));
  const gaps: Gap[] = [];
  const free: Gap[] = [];
  let asked = 0;
  for (const p of people) {
    for (const kind of HELD_KINDS) {
      const ask = live.filter((r) => r.kind === kind &&
        inScope(r.scope, p));
      if (ask.length === 0) continue;
      asked += 1;
      if (held(p.id, kind)) continue;
      const since = ask.map((r) => asksOf(r, p)).sort()[0] ?? today;
      const g: Gap = { employeeId: p.id, kind,
        ruleIds: ask.map((r) => r.id), since };
      (waived.has(key(p.id, kind)) ? free : gaps).push(g);
    }
  }
  return { gaps, waived: free, asked };
}

export interface RuleSummary { rule: DocRule; inScope: number;
  holding: number; waived: number; missing: number }

/** One line per active rule: the people it covers, how many hold the
 * kind, how many are waived, how many are missing. A person asked by
 * two rules counts once under each. */
export function summarise(people: readonly PersonLite[],
  rules: readonly DocRule[], held: (id: string, kind: HeldKind) => boolean,
  waivers: readonly Waiver[], today: string): RuleSummary[] {
  const w = waiverSet(waivers);
  return activeRules(rules).map((rule) => {
    const cover = rule.from > today ? [] : people.filter((p) =>
      inScope(rule.scope, p));
    const holding = cover.filter((p) => held(p.id, rule.kind)).length;
    const gone = cover.filter((p) => !held(p.id, rule.kind) &&
      w.has(key(p.id, rule.kind))).length;
    return { rule, inScope: cover.length, holding, waived: gone,
      missing: cover.length - holding - gone };
  });
}

export interface Filter { departmentId: string | null;
  grade: number | null }

export const NO_FILTER: Filter = { departmentId: null, grade: null };

export function filterGaps(gaps: readonly Gap[],
  people: readonly PersonLite[], f: Filter): Gap[] {
  const by = new Map(people.map((p) => [p.id, p]));
  return gaps.filter((g) => {
    const p = by.get(g.employeeId);
    if (p === undefined) return false;
    return (f.departmentId === null || p.departmentId === f.departmentId)
      && (f.grade === null || p.grade === f.grade);
  });
}

/** A reminder for the same person and kind inside this many days is
 * refused (one per person and kind per 7 days). */
export const REMIND_DAYS = 7;

export function mayRemind(log: readonly Reminder[], employeeId: string,
  kind: HeldKind, today: string): boolean {
  return !log.some((r) => r.employeeId === employeeId &&
    r.kind === kind && daysBetween(r.on, today) < REMIND_DAYS);
}

/** The person and kind pairs of `items` a reminder may go out for
 * today, each pair once. */
export function remindable(log: readonly Reminder[],
  items: readonly { employeeId: string; kind: HeldKind }[],
  today: string): { employeeId: string; kind: HeldKind }[] {
  const seen = new Set<string>();
  const out: { employeeId: string; kind: HeldKind }[] = [];
  for (const i of items) {
    const k = key(i.employeeId, i.kind);
    if (seen.has(k) || !mayRemind(log, i.employeeId, i.kind, today)) {
      continue;
    }
    seen.add(k);
    out.push(i);
  }
  return out;
}

/** The day the next reminder for this pair is allowed, or null. */
export function nextRemindOn(log: readonly Reminder[], employeeId: string,
  kind: HeldKind, today: string): string | null {
  const last = log.filter((r) => r.employeeId === employeeId &&
    r.kind === kind).map((r) => r.on).sort().at(-1);
  if (last === undefined || daysBetween(last, today) >= REMIND_DAYS) {
    return null;
  }
  return addDays(last, REMIND_DAYS);
}
