/**
 * The provider contract (LEDGER 24dp, task 30). Pure types: no import,
 * no network, no clock. A provider answers ONE already-guarded request;
 * the guard pipeline (guard.ts) is the only caller, so a screen never
 * talks to a provider directly and a real provider can be added later
 * without touching a screen (docs/guides/adding-a-real-provider.md).
 */

/** The five base seats of apps/web/src/nav/seats.ts. */
export type Seat = "employee" | "manager" | "hr" | "gm" | "it";
export const SEATS: readonly Seat[] = ["employee", "manager", "hr", "gm",
  "it"];
export type Lang = "en" | "ar";

declare const REDACTED: unique symbol;
/**
 * Text that went through `redact()`. A provider only ever receives this
 * type, so a raw question cannot reach one by mistake (the compiler
 * refuses it). The brand is erased at run time.
 */
export type RedactedText = string & { readonly [REDACTED]: true };

/** What kind of identifier a redaction removed (counts only, never text). */
export type RedactionKind = "email" | "phone" | "emirates-id" | "iban" |
  "card" | "passport" | "long-number" | "amount";
export type RedactionCounts = Readonly<Record<RedactionKind, number>>;

/** Who answers. `kind: "demo"` answers offline from documented rules. */
export interface ProviderInfo {
  id: string;
  label: { en: string; ar: string };
  kind: "demo" | "external";
  /** "none": nothing leaves the device. "network": a call is made. */
  calls: "none" | "network";
}

/** One request, after the guards. `prompt` carries no personal data. */
export interface AiRequest {
  /** Host-made key; the audit line and the answer carry it. */
  requestId: string;
  seat: Seat;
  lang: Lang;
  prompt: RedactedText;
  /** Hide amounts is on (or the seat sees no pay): money must not leave. */
  hideAmounts: boolean;
}

/** A line of an answer: words, or an amount in fils (drawn by <Money/>). */
export type AiLine =
  | { kind: "text"; text: string }
  | { kind: "money"; label: string; fils: bigint };

export interface AiRecordRef { label: string; href: string; detail?: string }

/** WHICH path answered: the 'Rules used' drawer shows exactly this. */
export type AiPath =
  | { kind: "rules"; ruleId: string; score: number;
    scope: "own" | "team" | "company" | "finder" }
  | { kind: "denied"; ruleId: string; why: "seat" | "pay-it" }
  | { kind: "none" }
  | { kind: "guard"; code: GuardCode };

/** Why the guards stopped a question before any provider saw it. */
export type GuardCode = "switched-off" | "empty" | "too-long" |
  "unknown-provider" | "provider-failed";

/** What a provider returns (the guard adds the report and the masks). */
export interface ProviderAnswer {
  path: AiPath;
  lines: AiLine[];
  records: AiRecordRef[];
  /** One plain sentence each: how it was worked out. */
  steps: string[];
  /** Rule ids nearest to the words, for "did you mean". */
  nearest: string[];
}

export interface AiProvider {
  info: ProviderInfo;
  answer(req: AiRequest): Promise<ProviderAnswer>;
}

/** What the guards did around one answer. Shown in the drawer. */
export interface GuardReport {
  seat: Seat;
  switchOn: boolean;
  redactions: RedactionCounts;
  redactionTotal: number;
  /** Money was masked (Hide amounts) or removed (IT sees no pay). */
  masked: boolean;
  payBlocked: boolean;
}

/** The guarded result: what a screen renders. */
export interface AiResponse extends ProviderAnswer {
  requestId: string;
  provider: ProviderInfo;
  guard: GuardReport;
}

/** The per-client switch (LEDGER 24dm: the master repo has it ON). */
export interface AiSettings {
  enabled: boolean;
  providerId: string;
}
export const DEFAULT_AI_SETTINGS: AiSettings = { enabled: true,
  providerId: "demo-model" };

/**
 * One audit line per question. NEVER the question, the prompt or any
 * answer text: ids, counts and flags only.
 */
export interface AiAuditRecord {
  requestId: string;
  /** ISO date of the demo's today (the host passes it; no clock here). */
  on: string;
  seat: Seat;
  providerId: string;
  path: AiPath["kind"];
  ruleId: string | null;
  guardCode: GuardCode | null;
  redactions: number;
  masked: boolean;
  payBlocked: boolean;
}
