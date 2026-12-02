import {
  CHAINS,
  nextStep,
  type ChainId,
  type Seat,
  type Signed,
} from "../flow/chain";

/**
 * A correction to a signed-off pay run, as plain data and pure rules
 * (LEDGER 24ac pattern, spec 7a; the screens are task 32). The run, its
 * figures and its sign-off are never changed: a correction is its own
 * record, prepared by HR (step one) and signed off along the run's own
 * chain, a different person at each step, with a recent code on the
 * last. Once the pay file exists nothing is recalled; a change is a
 * rectification, or a deduction carried into next month's run (LEDGER
 * 24az). Money is whole fils in a safe integer.
 *
 * Refusals carry the API's own error codes, so one catalogue of texts
 * (English and Arabic) serves the demo and the real routes.
 */
export type CorrKind = "overtime" | "deduction" | "other";
export const KINDS: readonly CorrKind[] = ["overtime", "deduction",
  "other"];

export type CorrDir = "owed-to-person" | "owed-back";
export const DIRS: readonly CorrDir[] = ["owed-to-person", "owed-back"];

export type CorrStatus = "draft" | "signed-off" | "declined" | "void";

export interface CorrLine {
  id: string;
  employee: string;
  kind: CorrKind;
  dir: CorrDir;
  fils: number;
  /** The line changes what the salary file pays this person. */
  onFile: boolean;
  note: string;
}

/** A step taken; `code` is true when a recent code was given. */
export interface CorrSign extends Signed { code: boolean }

export type EffectKind = "rectification" | "deduction" | "salary-file";
export type EffectStatus = "pending" | "carried" | "on-file";

export interface Effect {
  kind: EffectKind;
  employee: string;
  dir: CorrDir;
  fils: number;
  status: EffectStatus;
  /** The deduction's reference; null for the others. */
  ref: string | null;
}

export interface Correction {
  id: string;
  run: string;
  status: CorrStatus;
  reason: string;
  lines: CorrLine[];
  /** The run's chain when this correction was prepared. */
  chain: ChainId;
  /** One entry per step of the chain; null while open. */
  signs: (CorrSign | null)[];
  decidedBy: string | null;
  decidedOn: string | null;
  /** The reason a decline was given with; null for any other close. */
  declineReason: string | null;
  effects: Effect[];
}

/** A refused attempt that is kept and audited (the file already out). */
export interface Refusal extends Signed { code: string; correction: string }

export interface PayCorr {
  items: Correction[];
  refused: Refusal[];
  /** Next serial for an id. */
  next: number;
}

export interface PayCorrSlice { payCorr: PayCorr }

export const CORR_INITIAL: PayCorrSlice = { payCorr: { items: [],
  refused: [], next: 1 } };

export const isFils = (n: unknown): n is number => typeof n === "number" &&
  Number.isSafeInteger(n) && n > 0 && n <= 100_000_000_000;

/** A line as typed, before it has an id. */
export interface LineInput {
  employee: string;
  kind: CorrKind;
  dir: CorrDir;
  fils: number;
  onFile: boolean;
  note: string;
}

export type Why =
  | "RUN_NOT_APPROVED" | "FORBIDDEN" | "SOD_VIOLATION" | "MFA_REQUIRED"
  | "PAY_CORRECTION_NOT_DRAFT" | "PAY_CORRECTION_PERSON_NOT_IN_RUN"
  | "CORRECTION_FILE_ISSUED" | "VALIDATION_FAILED";

const hasOnFile = (ls: readonly { onFile: boolean }[]): boolean =>
  ls.some((l) => l.onFile);
export const changesFile = (c: Pick<Correction, "lines">): boolean =>
  hasOnFile(c.lines);

export const seatsOf = (c: Pick<Correction, "chain">): readonly Seat[] =>
  CHAINS[c.chain];

/** The position (0-based) waiting to be signed, or null. */
export const waitingAt = (c: Correction): number | null =>
  c.status !== "draft" ? null : nextStep(c.signs);

/** True when the step is the last one (it asks for a recent code). */
export const isLast = (c: Pick<Correction, "chain">, step: number):
  boolean => step === CHAINS[c.chain].length - 1;

/** Why a correction may not be prepared now; null when it may. */
export function whyNotCreate(ctx: { seat: Seat | null; signedOff: boolean;
  fileOut: boolean; known: readonly string[]; lines: readonly LineInput[];
  reason: string }): Why | null {
  if (ctx.seat !== "hr") return "FORBIDDEN";
  if (!ctx.signedOff) return "RUN_NOT_APPROVED";
  const r = ctx.reason.trim();
  if (r.length < 3 || r.length > 500) return "VALIDATION_FAILED";
  if (ctx.lines.length < 1 || ctx.lines.length > 200) {
    return "VALIDATION_FAILED";
  }
  if (ctx.lines.some((l) => !isFils(l.fils) || !KINDS.includes(l.kind) ||
    !DIRS.includes(l.dir) || l.note.length > 200)) {
    return "VALIDATION_FAILED";
  }
  if (ctx.lines.some((l) => !ctx.known.includes(l.employee))) {
    return "PAY_CORRECTION_PERSON_NOT_IN_RUN";
  }
  return ctx.fileOut && hasOnFile(ctx.lines) ? "CORRECTION_FILE_ISSUED"
    : null;
}

/** Why `person` at `seat` may not sign the next step; null when may. */
export function whyNotSign(c: Correction, ctx: { person: string;
  seat: Seat | null; signedOff: boolean; fileOut: boolean;
  code: boolean }): Why | null {
  if (c.status !== "draft") return "PAY_CORRECTION_NOT_DRAFT";
  if (!ctx.signedOff) return "RUN_NOT_APPROVED";
  const step = nextStep(c.signs);
  if (step === null) return "PAY_CORRECTION_NOT_DRAFT";
  if (c.signs.some((x) => x?.by === ctx.person)) return "SOD_VIOLATION";
  if (ctx.seat === null || seatsOf(c)[step] !== ctx.seat) {
    return "FORBIDDEN";
  }
  if (isLast(c, step) && !ctx.code) return "MFA_REQUIRED";
  if (isLast(c, step) && changesFile(c) && ctx.fileOut) {
    return "CORRECTION_FILE_ISSUED";
  }
  return null;
}

/** Decline: any seat of the chain may close a draft it will not sign. */
export function whyNotDecline(c: Correction, ctx: { seat: Seat | null }):
  Why | null {
  if (c.status !== "draft") return "PAY_CORRECTION_NOT_DRAFT";
  return ctx.seat === null ? "FORBIDDEN" : null;
}

/** Void: a draft only, by its preparer or the General Manager. */
export function whyNotVoid(c: Correction, ctx: { person: string;
  seat: Seat | null }): Why | null {
  if (c.status !== "draft") return "PAY_CORRECTION_NOT_DRAFT";
  return c.signs[0]?.by === ctx.person || ctx.seat === "gm" ? null
    : "FORBIDDEN";
}

const signed = (l: LineInput | CorrLine): number =>
  l.dir === "owed-to-person" ? l.fils : -l.fils;

/** Net signed fils per person (owed to the person less owed back). */
export function netBy(lines: readonly (LineInput | CorrLine)[]):
  [string, number][] {
  const m = new Map<string, number>();
  for (const l of lines) m.set(l.employee, (m.get(l.employee) ?? 0) +
    signed(l));
  return [...m].sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0);
}

/** The deduction reference of a correction: PC and the id's digits. */
export const deductionRef = (id: string): string =>
  `PC${id.replace(/\D/g, "").padStart(6, "0")}`;

/**
 * What signing off does, per person: lines that change the file are set
 * apart; the rest net to a rectification (owed to the person) or a
 * deduction carried into next month (owed back).
 */
export function effectsOf(c: Pick<Correction, "id" | "lines">): Effect[] {
  const out: Effect[] = [];
  for (const [employee, n] of netBy(c.lines.filter((l) => l.onFile))) {
    if (n !== 0) out.push({ kind: "salary-file", employee, status:
      "on-file", dir: n > 0 ? "owed-to-person" : "owed-back",
    fils: Math.abs(n), ref: null });
  }
  for (const [employee, n] of netBy(c.lines.filter((l) => !l.onFile))) {
    if (n > 0) out.push({ kind: "rectification", employee, status:
      "pending", dir: "owed-to-person", fils: n, ref: null });
    else if (n < 0) out.push({ kind: "deduction", employee, status:
      "carried", dir: "owed-back", fils: -n, ref: deductionRef(c.id) });
  }
  return out;
}

export interface Totals { toPeople: number; back: number }

export function totalsOf(lines: readonly (LineInput | CorrLine)[]): Totals {
  let toPeople = 0;
  let back = 0;
  for (const l of lines) {
    if (l.dir === "owed-to-person") toPeople += l.fils;
    else back += l.fils;
  }
  return { toPeople, back };
}
