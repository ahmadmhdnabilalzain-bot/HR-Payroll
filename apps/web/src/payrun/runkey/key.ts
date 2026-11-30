/**
 * Repeat-safe pay-run creation (PAY-033), the demo's side of what
 * packages/api already does (idempotency_key, request_hash,
 * RUN_EXISTS_FOR_PERIOD, IDEMPOTENCY_KEY_REUSED). The request key is
 * derived, never random: company + period + the attempt number kept in
 * the demo state. A retry re-sends the same key; the attempt number
 * moves on only when the earlier run for that period was voided.
 */
export const COMPANY = "mubinflow-demo";

/** Periods whose run is already in the demo story (the October run). */
export const SEEDED_RUNS: Readonly<Record<string, string>> =
  { "2026-10": "run-2026-10" };

export type RunStatus = "draft" | "signed-off" | "void";

export interface RunRec {
  id: string;
  period: string;
  key: string;
  /** What the request said; the same key with another body conflicts. */
  body: string;
  status: RunStatus;
  by: string;
  on: string;
}

export type Outcome =
  | { kind: "created"; runId: string; period: string; key: string }
  | { kind: "repeat"; runId: string; period: string; key: string }
  | { kind: "exists"; runId: string; period: string; key: string }
  | { kind: "conflict"; runId: string; period: string; key: string };

export interface RunKeySlice {
  runKey: {
    runs: RunRec[];
    /** Per period: how many earlier runs were voided (the attempt). */
    attempts: Record<string, number>;
    /** Repeats absorbed so far (a double click, a retry). */
    absorbed: number;
    last: Outcome | null;
  };
}

export const RUNKEY_INITIAL: RunKeySlice =
  { runKey: { runs: [], attempts: {}, absorbed: 0, last: null } };

export type RunKeyAction =
  | { type: "runkey-create"; period: string; body: string; key: string;
    by: string; on: string }
  | { type: "runkey-void"; id: string; by: string; on: string }
  | { type: "runkey-sign-off"; id: string; by: string; on: string };

export const requestKey = (period: string, attempt: number): string =>
  `${COMPANY}:${period}:${attempt}`;

export const requestBody = (period: string): string =>
  `${COMPANY}|${period}|monthly`;

export const runIdOf = (period: string, attempt: number): string =>
  attempt === 0 ? `run-${period}` : `run-${period}-${attempt + 1}`;

const liveRun = (r: RunKeySlice["runKey"], period: string):
  string | null => {
  const mine = r.runs.find((x) => x.period === period && x.status !== "void");
  if (mine !== undefined) return mine.id;
  const seeded = SEEDED_RUNS[period];
  const voided = r.runs.some((x) => x.id === seeded && x.status === "void");
  return seeded === undefined || voided ? null : seeded;
};

/** The key the next request for a period carries (same until voided). */
export const nextKey = (r: RunKeySlice["runKey"], period: string): string =>
  requestKey(period, r.attempts[period] ?? 0);

/** What a create request does, as a pure function of the state. */
export function decide(r: RunKeySlice["runKey"], a: Extract<RunKeyAction,
  { type: "runkey-create" }>): Outcome {
  const base = { period: a.period, key: a.key };
  const seen = r.runs.find((x) => x.key === a.key);
  if (seen !== undefined) {
    return { ...base, runId: seen.id,
      kind: seen.body === a.body ? "repeat" : "conflict" };
  }
  const live = liveRun(r, a.period);
  if (live !== null) return { ...base, kind: "exists", runId: live };
  const n = r.attempts[a.period] ?? 0;
  return { ...base, kind: "created", runId: runIdOf(a.period, n) };
}

function setStatus(r: RunKeySlice["runKey"], id: string, from: RunStatus,
  to: RunStatus, period: string | null): RunKeySlice["runKey"] | null {
  const rec = r.runs.find((x) => x.id === id);
  if (rec === undefined || rec.status !== from) return null;
  const attempts = period === null ? r.attempts
    : { ...r.attempts, [period]: (r.attempts[period] ?? 0) + 1 };
  return { ...r, attempts,
    runs: r.runs.map((x) => x === rec ? { ...x, status: to } : x) };
}

export function reduceRunKey<S extends RunKeySlice>(s: S, a: RunKeyAction):
  S {
  const r = s.runKey;
  switch (a.type) {
    case "runkey-create": {
      const o = decide(r, a);
      const rec: RunRec = { id: o.runId, period: a.period, key: a.key,
        body: a.body, status: "draft", by: a.by, on: a.on };
      return { ...s, runKey: { ...r, last: o,
        runs: o.kind === "created" ? [...r.runs, rec] : r.runs,
        absorbed: o.kind === "created" ? r.absorbed : r.absorbed + 1 } };
    }
    case "runkey-void": {
      const rec = r.runs.find((x) => x.id === a.id);
      const next = setStatus(r, a.id, "draft", "void", rec?.period ?? null);
      return next === null ? s : { ...s, runKey: next };
    }
    case "runkey-sign-off": {
      const next = setStatus(r, a.id, "draft", "signed-off", null);
      return next === null ? s : { ...s, runKey: next };
    }
  }
}
