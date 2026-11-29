import {
  isChainId,
  whyNotSign,
  whyNotUndo,
  type ChainId,
  type Signs,
} from "./chain";
import {
  issued,
  whyNotClose,
  whyNotIssue,
  whyNotResult,
  whyNotSubmit,
  ROUTES,
  type DemoSend,
  type ResultLine,
  type Route,
  type RunFlow,
  type RunFlowSlice,
  seatOfSession,
} from "./model";

/**
 * The pay run's chain and file lifecycle, one reducer (LEDGER 24bf).
 * Every refusal returns the state untouched, except a second issue
 * attempt, which is kept (and audited) with the name of the file that
 * already exists. Who may act is read from the signed-in seat; the
 * screens pass the person and the demo's day.
 */
export type RunFlowAction =
  | { type: "rf-chain"; which: "run" | "other"; chain: ChainId;
    run: string; by: string; on: string }
  | { type: "rf-check"; run: string; verdict: "checked" | "sent-back";
    maker: string; seed: string; by: string; on: string; reason: string }
  | { type: "rf-check-undo"; run: string; maker: string; seed: string;
    by: string }
  | { type: "rf-resubmit"; run: string; by: string; on: string }
  | { type: "rf-issue"; run: string; by: string; on: string; name: string;
    people: number; total: number; blockers: string[] }
  | { type: "rf-submit"; by: string; on: string; via: Route; ref: string;
    demo?: DemoSend }
  | { type: "rf-result"; by: string; on: string; lines: ResultLine[];
    source: "typed" | "list" | "demo" }
  | { type: "rf-close"; by: string; on: string; ledgerPaid: boolean;
    reconciled: boolean; others: { type: string; state: string;
      line: number | null; rect: string | null }[] };

export const RUNFLOW_TYPES = ["rf-chain", "rf-check", "rf-check-undo",
  "rf-resubmit", "rf-issue", "rf-submit", "rf-result", "rf-close"] as const;

type Host = RunFlowSlice & { role: string; readOnly: boolean;
  seatGrants: readonly string[]; decided: Record<string, string> };

/* eslint-disable no-control-regex */
const CLEAN = /[\u0000-\u001f\u007f‪-‮⁦-⁩]/g;
export const clean = (t: string, max: number): string =>
  t.replace(CLEAN, " ").trim().slice(0, max);

const swap = <S extends Host>(s: S, f: Partial<RunFlow>): S =>
  ({ ...s, runFlow: { ...s.runFlow, ...f } });

/** The three steps of the run, for the rules that look at the chain. */
function signsFor(s: Host, a: { run: string; maker: string;
  seed: string }): Signs {
  const f = s.runFlow;
  const now = f.check === undefined ? { by: a.seed, on: "" }
    : f.check === null || f.check.verdict === "sent-back" ? null
      : { by: f.check.by, on: f.check.on };
  const final = s.decided[a.run] === "approve" ? { by: "final", on: "" }
    : null;
  return [{ by: a.maker, on: "" }, now, final];
}

export function reduceRunFlow<S extends Host>(s: S, a: RunFlowAction): S {
  const f = s.runFlow;
  const seat = seatOfSession(s);
  switch (a.type) {
    case "rf-chain": {
      if (s.role !== "gm" || s.readOnly || !isChainId(a.chain)) return s;
      const from = a.which === "run" ? f.chain : f.otherChain;
      if (from === a.chain) return s;
      // The run in hand keeps the chain it was signed under.
      if (a.which === "run" && (issued(f) ||
        s.decided[a.run] !== undefined)) return s;
      const edit = { by: a.by, on: a.on, which: a.which, from,
        to: a.chain };
      return swap(s, { ...(a.which === "run"
        ? { chain: a.chain, ...(a.chain === "hr-gm" ? { hold: null } : {}) }
        : { otherChain: a.chain }), edits: [...f.edits, edit] });
    }
    case "rf-check": {
      if (f.chain !== "hr-finance-gm" || issued(f)) return s;
      if (s.decided[a.run] !== undefined) return s;
      if (whyNotSign(f.chain, signsFor(s, a), 1, a.by, seat) !== null) {
        return s;
      }
      const reason = clean(a.reason, 300);
      if (a.verdict === "sent-back" && reason.length < 3) return s;
      return swap(s, { check: { verdict: a.verdict, by: a.by, on: a.on,
        reason }, hold: a.verdict === "checked" ? null : a.run });
    }
    case "rf-check-undo": {
      if (f.chain !== "hr-finance-gm") return s;
      const signs = signsFor(s, a);
      const mine = f.check === undefined || f.check?.by === a.by;
      if (!mine || f.check === null) return s;
      // A sent-back step has no tick, so it is its own latest step.
      const withSent: Signs = f.check !== undefined &&
        f.check.verdict === "sent-back"
        ? [signs[0] ?? null, { by: a.by, on: "" }, signs[2] ?? null]
        : signs;
      return whyNotUndo(withSent, 1, a.by, issued(f)) === null
        ? swap(s, { check: null, hold: a.run }) : s;
    }
    case "rf-resubmit": {
      if (seat !== "hr" || f.check === undefined || f.check === null ||
        f.check.verdict !== "sent-back" || issued(f)) return s;
      return swap(s, { check: null });
    }
    case "rf-issue": {
      if (seat !== "hr") return s;
      const name = clean(a.name, 120);
      if (f.file !== null) {
        return swap(s, { refused: [...f.refused, { by: a.by, on: a.on,
          file: f.file.name }].slice(-20) });
      }
      const why = whyNotIssue(f, { signedOff: s.decided[a.run] ===
        "approve", by: a.by, blockers: a.blockers, people: a.people,
      total: a.total });
      if (why !== null || name === "") return s;
      return swap(s, { file: { by: a.by, on: a.on, run: a.run, name,
        people: a.people, total: a.total } });
    }
    case "rf-submit": {
      if (seat !== "hr") return s;
      const ref = clean(a.ref, 80);
      if (!ROUTES.includes(a.via) || whyNotSubmit(f, ref) !== null) {
        return s;
      }
      // The Demo channel needs its rule; no other route may carry one.
      if ((a.via === "demo") !== (a.demo !== undefined)) return s;
      return swap(s, { submit: { by: a.by, on: a.on, via: a.via, ref,
        ...(a.demo === undefined ? {} : { demo: a.demo }) } });
    }
    case "rf-result": {
      if (seat !== "hr") return s;
      const lines = a.lines.map((l) => ({ ...l, name: clean(l.name, 120),
        why: clean(l.why, 200) }));
      if (whyNotResult(f, lines) !== null) return s;
      // A demo answer is read only from a send through the demo.
      if ((a.source === "demo") !== (f.submit?.via === "demo")) return s;
      return swap(s, { result: { by: a.by, on: a.on, lines,
        source: a.source } });
    }
    case "rf-close": {
      if (seat !== "finance" && seat !== "gm") return s;
      return whyNotClose(f, { ledgerPaid: a.ledgerPaid,
        reconciled: a.reconciled, by: a.by, others: a.others }) === null
        ? swap(s, { close: { by: a.by, on: a.on } }) : s;
    }
  }
}
