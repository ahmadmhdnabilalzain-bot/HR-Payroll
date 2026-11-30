import {
  DEFAULT_CHAIN,
  CHAINS,
  type ChainId,
  type Seat,
  type Signed,
  type Signs,
} from "./chain";

/**
 * The pay run's chain and its file lifecycle, as plain data and pure
 * rules (LEDGER 24bf). One run a month for a pay group; the pay file
 * has one life: issued, submitted, paid or rejected per person,
 * reconciled, closed. After the file is issued nothing about the run is
 * taken back: a change is a rectification, an Other payment linked to
 * the run (otherpay), never an edit of the run.
 *
 * Money is whole fils in a safe integer (the web state is saved as
 * JSON), checked on the way in.
 */
export type Route = "portal" | "email" | "host" | "exchange" | "demo";
export const ROUTES: readonly Route[] = ["portal", "email", "host",
  "exchange", "demo"];

/**
 * What the Demo channel was told and answered at the send (LEDGER
 * 24cb). The rule is stored with the send so a reload reads the same
 * answer. Nothing was sent to any institution.
 */
export interface DemoSend {
  /** File line numbers the demo returns. */
  rejectLines: number[];
  /** The demo says the payer's funds are short. */
  fundsShort: boolean;
  /** The demo's funds answer at the send. */
  funds: "confirmed" | "insufficient";
  /** The demo file layout the file went in (bankchan); absent on a
   * send made before layouts, which reads as before. */
  layout?: string;
  /** File line numbers the demo leaves out of its result. */
  dropLines?: number[];
  /** The demo adds one result line that was never sent. */
  extra?: boolean;
}

export interface FlowFile extends Signed {
  /** The run's decision id, so only that decision is locked once the
   * file exists (older saved states lack it: all decisions locked). */
  run?: string;
  name: string;
  people: number;
  total: number;
}

export interface FlowSubmit extends Signed {
  via: Route;
  /** The institution's own reference for the file, as typed. */
  ref: string;
  /** Present only when `via` is the Demo channel. */
  demo?: DemoSend;
}

export interface ResultLine {
  /** The file's own line number. */
  line: number;
  name: string;
  fils: number;
  status: "paid" | "rejected";
  /** Why it came back, as the institution said it (rejected only). */
  why: string;
}

export interface FlowResult extends Signed {
  lines: ResultLine[];
  source: "typed" | "list" | "demo";
}

export interface FlowCheck extends Signed {
  verdict: "checked" | "sent-back";
  reason: string;
}

export interface FlowRefusal extends Signed { file: string }

export interface ChainEdit extends Signed {
  which: "run" | "other";
  from: ChainId;
  to: ChainId;
}

export interface RunFlow {
  /** The chain a pay run follows (Setup, Who signs off what). */
  chain: ChainId;
  /** The chain an Other payment follows. */
  otherChain: ChainId;
  /** undefined: untouched, so the seeded Finance check stands. */
  check: FlowCheck | null | undefined;
  /** The run whose final sign-off waits for a Finance check taken back
   * or sent back: the General Manager's "decide" is refused for it
   * whoever dispatches it (demo/state.tsx). Null: nothing held. */
  hold: string | null;
  file: FlowFile | null;
  submit: FlowSubmit | null;
  result: FlowResult | null;
  close: Signed | null;
  /** Second issue attempts that were refused. */
  refused: FlowRefusal[];
  edits: ChainEdit[];
}

export interface RunFlowSlice { runFlow: RunFlow }

export const FLOW_INITIAL: RunFlowSlice = { runFlow: {
  chain: DEFAULT_CHAIN, otherChain: DEFAULT_CHAIN, check: undefined,
  file: null, submit: null, result: null, close: null, hold: null,
  refused: [],
  edits: [] } };

export const isFils = (n: unknown): n is number => typeof n === "number" &&
  Number.isSafeInteger(n) && n >= 0 && n <= 1_000_000_000_000;

/** The Finance check as it stands: the seeded one until anyone acts. */
export interface EffectiveCheck extends FlowCheck { seeded: boolean }

/**
 * The untouched story shows the Finance step done by the person who
 * holds the Finance officer seat (demo/seats.ts), before the General
 * Manager's step, on the demo's day. Once anyone takes the step back or
 * redoes it, the stored answer stands, and the seed is gone.
 */
export function checkOf(f: RunFlow, seed: { by: string; on: string })
  : EffectiveCheck | null {
  if (f.check === undefined) {
    return { verdict: "checked", by: seed.by, on: seed.on, reason: "",
      seeded: true };
  }
  return f.check === null ? null : { ...f.check, seeded: false };
}

export interface RunPeople { maker: string; check: string | null;
  final: string | null }

/** The run's three steps as the machine reads them. */
export function runSigns(f: RunFlow, maker: Signed,
  seed: { by: string; on: string }, final: Signed | null): Signs {
  const c = checkOf(f, seed);
  const checked = c !== null && c.verdict === "checked"
    ? { by: c.by, on: c.on } : null;
  return CHAINS[f.chain].length === 2 ? [maker, final]
    : [maker, checked, final];
}

/** True once the pay file exists: nothing is taken back after this. */
export const issued = (f: RunFlow): boolean => f.file !== null;

export type LifeState = "not-issued" | "issued" | "submitted" | "paid" |
  "rejected" | "closed";

/** Where the file stands, in one word. */
export function lifeOf(f: RunFlow): LifeState {
  if (f.close !== null) return "closed";
  if (f.result !== null) {
    return f.result.lines.some((l) => l.status === "rejected")
      ? "rejected" : "paid";
  }
  if (f.submit !== null) return "submitted";
  return f.file !== null ? "issued" : "not-issued";
}

export const rejectedLines = (f: RunFlow): ResultLine[] =>
  f.result === null ? [] : f.result.lines.filter((l) =>
    l.status === "rejected");

/** The shape of an Other payment this module needs (no import cycle). */
export interface Settling { type: string; state: string;
  line: number | null; rect: string | null }

/** Rejected lines with no paid rectification yet. */
export function rejectedOpen(f: RunFlow, others: readonly Settling[])
  : ResultLine[] {
  return rejectedLines(f).filter((l) => !others.some((o) =>
    o.type === "rectification" && o.rect === "rejected-line" &&
    o.line === l.line && o.state === "paid"));
}

/** The sum of the lines the institution returned, in fils. */
export const rejectedFils = (f: RunFlow): number =>
  rejectedLines(f).reduce((a, l) => a + l.fils, 0);

export type FlowWhy =
  | "not-signed" | "already-issued" | "not-issued" | "not-submitted"
  | "already-submitted" | "already-recorded" | "no-result"
  | "bad-line" | "need-ref" | "need-reason" | "issuer-signed"
  | "not-ledger-paid" | "not-reconciled" | "rejected-open"
  | "closer-issued" | "closed" | "empty" | "bad-amount";

/** Why a pay file may not be issued now. */
export function whyNotIssue(f: RunFlow, ctx: { signedOff: boolean;
  by: string; blockers: readonly string[]; people: number;
  total: number }): FlowWhy | null {
  if (f.file !== null) return "already-issued";
  if (!ctx.signedOff) return "not-signed";
  if (ctx.blockers.includes(ctx.by)) return "issuer-signed";
  if (!isFils(ctx.total)) return "bad-amount";
  return ctx.people > 0 ? null : "empty";
}

export function whyNotSubmit(f: RunFlow, ref: string): FlowWhy | null {
  if (f.file === null) return "not-issued";
  if (f.submit !== null) return "already-submitted";
  return ref.trim().length < 2 ? "need-ref" : null;
}

export function whyNotResult(f: RunFlow, lines: readonly ResultLine[])
  : FlowWhy | null {
  if (f.file === null) return "not-issued";
  if (f.submit === null) return "not-submitted";
  if (f.result !== null) return "already-recorded";
  if (lines.length === 0) return "no-result";
  if (lines.some((l) => !isFils(l.fils) || !Number.isInteger(l.line) ||
    l.line < 1)) return "bad-line";
  if (lines.some((l) => l.status === "rejected" &&
    l.why.trim().length < 2)) return "need-reason";
  return null;
}

/** Why the run may not be closed now (reconciled, paid, nothing open). */
export function whyNotClose(f: RunFlow, ctx: { ledgerPaid: boolean;
  reconciled: boolean; by: string; others: readonly Settling[] })
  : FlowWhy | null {
  if (f.close !== null) return "closed";
  if (f.result === null) return "no-result";
  if (f.file !== null && f.file.by === ctx.by) return "closer-issued";
  if (!ctx.ledgerPaid) return "not-ledger-paid";
  if (!ctx.reconciled) return "not-reconciled";
  return rejectedOpen(f, ctx.others).length > 0 ? "rejected-open" : null;
}

export interface FileLine { line: number; name: string; fils: number }

/** What a result list says about each line it names. */
export type Marks = Record<number, { status: ResultLine["status"];
  why: string }>;

const PAID = /^(paid|accepted|ok|settled)$/i;
const BACK = /^(rejected|returned|failed|refused)$/i;

/**
 * A simple list typed or pasted from the institution's own report:
 * one row each, "12, returned, account closed". A line number the file
 * does not have, or a word that is neither paid nor returned, is
 * reported by its text and left out; nothing is guessed.
 */
export function parseResultList(text: string,
  known: readonly FileLine[]): { marks: Marks; bad: string[] } {
  const marks: Marks = {};
  const bad: string[] = [];
  for (const raw of text.split(/\r?\n/)) {
    const row = raw.trim();
    if (row === "") continue;
    const [no, word, ...rest] = row.split(/[,;\t]\s*/);
    const line = Number(no);
    const ok = known.some((k) => k.line === line);
    if (!Number.isInteger(line) || !ok || word === undefined) {
      bad.push(row);
    } else if (PAID.test(word.trim())) {
      marks[line] = { status: "paid", why: "" };
    } else if (BACK.test(word.trim())) {
      marks[line] = { status: "rejected", why: rest.join(", ").trim() };
    } else bad.push(row);
  }
  return { marks, bad };
}

/** The result as the reducer takes it: every line, paid unless marked. */
export function resultLines(known: readonly FileLine[], marks: Marks)
  : ResultLine[] {
  return known.map((k) => ({ line: k.line, name: k.name, fils: k.fils,
    status: marks[k.line]?.status ?? "paid",
    why: marks[k.line]?.why ?? "" }));
}

/** The seat a signed-in person sits in for the chain, or null. */
export function seatOfSession(s: { role: string; readOnly: boolean;
  seatGrants: readonly string[] }): Seat | null {
  if (s.readOnly) return null;
  if (s.role === "hr") return "hr";
  if (s.role === "gm") return "gm";
  return s.seatGrants.includes("finance_officer") ? "finance" : null;
}
