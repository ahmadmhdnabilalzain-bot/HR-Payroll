/**
 * The second step (SEC-005): before a sensitive action, the person
 * enters a code again. Pure rules, judged on the demo clock (whole
 * minutes since midnight of the demo day), never on the real one.
 *
 * The demo uses a labelled TEST code shown on screen. It is not an
 * authenticator and not a real second factor; the server's own check
 * (packages/api auth/guard.ts, MFA_RECENT_MINUTES) is the real one.
 */
export type ActionId = "pay-run-sign-off" | "bank-detail-change" |
  "salary-change" | "payment-send" | "month-end" | "access-change";

export interface ActionDef {
  id: ActionId;
  /** True when a demo screen asks for the step when it is on. */
  wired: boolean;
  /** Contract route ids the server protects with a recent code. */
  routes: readonly string[];
}

export const ACTIONS: readonly ActionDef[] = [
  { id: "pay-run-sign-off", wired: true,
    routes: ["approvePayRun", "signOffPayRun"] },
  { id: "bank-detail-change", wired: true,
    routes: ["putEmployeeBank", "getEmployeeBank",
      "signOffAccountCorrection"] },
  { id: "salary-change", wired: false, routes: ["putEmployeeSalary"] },
  { id: "payment-send", wired: false, routes: ["submitPayment",
    "putPaymentChannel", "downloadSifFile", "downloadSalaryFile"] },
  { id: "month-end", wired: false, routes: ["signOffMonthEnd",
    "bookMonthEnd"] },
  { id: "access-change", wired: false, routes: ["putPayRunChain"] },
];

export const WIRED: readonly ActionId[] = ACTIONS
  .filter((a) => a.wired).map((a) => a.id);

/** The labelled demo code. Shown on screen; never a real factor. */
export const DEMO_TEST_CODE = "246810";
export const CODE_LENGTH = 6;
/** The demo day starts at 09:00. */
export const CLOCK_START = 9 * 60;

export interface SecondStepConfig {
  enabled: boolean;
  required: readonly ActionId[];
  windowMin: number;
  maxAttempts: number;
  lockMin: number;
}

/** OFF by default: nothing in the sample company changes. */
export const DEFAULT_CONFIG: SecondStepConfig = { enabled: false,
  required: WIRED, windowMin: 15, maxAttempts: 3, lockMin: 10 };

export const BOUNDS = {
  windowMin: [1, 480], maxAttempts: [2, 10], lockMin: [1, 120],
} as const;

export type Outcome = "passed" | "failed" | "locked";

export interface ChallengeEntry {
  id: number;
  personId: string;
  who: string;
  role: string;
  action: ActionId;
  outcome: Outcome;
  /** Demo clock minute. */
  atMin: number;
  /** ISO day of the demo. */
  on: string;
}

export const inBounds = (key: keyof typeof BOUNDS, n: number): boolean =>
  Number.isInteger(n) && n >= BOUNDS[key][0] && n <= BOUNDS[key][1];

export const isRequired = (c: SecondStepConfig, a: ActionId): boolean =>
  c.enabled && c.required.includes(a);

const mine = (log: readonly ChallengeEntry[], p: string) =>
  log.filter((e) => e.personId === p);

export function lastPassed(log: readonly ChallengeEntry[], p: string)
  : number | null {
  let at: number | null = null;
  for (const e of mine(log, p)) {
    if (e.outcome === "passed" && (at === null || e.atMin > at)) {
      at = e.atMin;
    }
  }
  return at;
}

export function isFresh(log: readonly ChallengeEntry[], p: string,
  nowMin: number, windowMin: number): boolean {
  const at = lastPassed(log, p);
  return at !== null && nowMin >= at && nowMin - at <= windowMin;
}

/** The minute a lock ends, or null when not locked at `nowMin`. */
export function lockedUntil(log: readonly ChallengeEntry[], p: string,
  c: SecondStepConfig, nowMin: number): number | null {
  let at: number | null = null;
  for (const e of mine(log, p)) {
    if (e.outcome === "locked" && (at === null || e.atMin > at)) {
      at = e.atMin;
    }
  }
  if (at === null) return null;
  const until = at + c.lockMin;
  return nowMin < until ? until : null;
}

/** Wrong codes since the last pass or lock. */
export function failuresSince(log: readonly ChallengeEntry[], p: string)
  : number {
  let n = 0;
  for (const e of mine(log, p)) {
    if (e.outcome === "failed") n += 1;
    else n = 0;
  }
  return n;
}

export const attemptsLeft = (log: readonly ChallengeEntry[], p: string,
  c: SecondStepConfig): number =>
  Math.max(0, c.maxAttempts - failuresSince(log, p));

/** Asked now: the setting is on for the action and no fresh pass. */
export function needsChallenge(log: readonly ChallengeEntry[],
  c: SecondStepConfig, a: ActionId, p: string, nowMin: number): boolean {
  return isRequired(c, a) && !isFresh(log, p, nowMin, c.windowMin);
}

export const cleanCode = (t: string): string => t.replace(/\s+/g, "");
export const wellFormed = (t: string): boolean =>
  new RegExp(`^\\d{${CODE_LENGTH}}$`).test(cleanCode(t));

/** What one entered code does: pass, fail, or fail and lock. */
export function judge(log: readonly ChallengeEntry[], c: SecondStepConfig,
  p: string, nowMin: number, code: string): Outcome[] {
  if (lockedUntil(log, p, c, nowMin) !== null) return [];
  if (cleanCode(code) === DEMO_TEST_CODE) return ["passed"];
  return failuresSince(log, p) + 1 >= c.maxAttempts
    ? ["failed", "locked"] : ["failed"];
}

export const clockText = (min: number): string => {
  const m = ((min % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:` +
    String(m % 60).padStart(2, "0");
};
