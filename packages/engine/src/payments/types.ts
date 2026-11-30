import type { Fils } from "../money";

/**
 * The payment channel port (LEDGER 24cb). A channel is how the issued
 * pay file reaches the payer: a download a named person uploads, an
 * email draft, a demo channel, or (later) a host-to-host link. This file
 * holds only types: no network, no clock, no randomness, no hashing.
 *
 * Two rules shape every type here:
 * - there is no `cancel`: once a file is issued nothing is recalled
 *   (LEDGER 24az); a change is a rectification, never an edit;
 * - there is no credential in the port: a channel is configured with a
 *   secret NAME (`secretRef`), and whoever builds a real transport
 *   resolves the name at call time and keeps the value out of every
 *   type, log and audit line.
 */

/** The implementations a company can choose between. */
export type ChannelId =
  | "file-download" | "email-to-branch" | "sandbox" | "host-to-host";

export const CHANNEL_IDS: readonly ChannelId[] = ["file-download",
  "email-to-branch", "sandbox", "host-to-host"];

/** What a human sees: how the file travels. */
export type ChannelKind =
  | "file-download" | "portal-upload" | "email" | "host-to-host"
  | "exchange-house" | "demo";

/**
 * The per-client setting `channel` of the module `payments`. `name` is
 * the display name ("" means the words' default for the channel).
 */
export interface ChannelSetting {
  id: ChannelId;
  name: string;
  /** Sandbox only: the file's line numbers the demo channel returns. */
  rejectLines?: readonly number[];
  /** Sandbox only: the demo says the payer's funds are short. */
  fundsShort?: boolean;
  /** Host to host only: the NAME of a secret, never its value. */
  secretRef?: string;
}

/**
 * What a channel is, in ids and keys: the words (English and Arabic)
 * live with the screens, which fill `{payrollBank}` and the like from
 * the company's own words.
 */
export interface ChannelDescription {
  id: ChannelId;
  name: string;
  kind: ChannelKind;
  /** True: nothing real is reached; no screen may read it as a link. */
  simulated: boolean;
  /** True: the channel itself moves the file; false: a person does. */
  sendsByItself: boolean;
  /** The reference is typed by a person (true) or made by the channel. */
  referenceTyped: boolean;
  labelKey: string;
  helpKey: string;
  /** What a human must do, as keys in order. Empty: nothing. */
  humanSteps: readonly string[];
}

export interface PackageLine {
  /** The file's own line number (1 for the first employee record). */
  line: number;
  fils: Fils;
}

/** What is known about a package without opening the file. */
export interface PackageManifest {
  runId: string;
  fileName: string;
  /** SHA-256 of the file text, hex, made by the caller. */
  fileHash: string;
  count: number;
  total: Fils;
  /** Amounts by line only: no name, no account, no id. */
  lines: readonly PackageLine[];
}

export interface PaymentPackage {
  /** The file as issued, unchanged. */
  text: string;
  manifest: PackageManifest;
}

/** What the caller reads from the issued file and the run. */
export interface PayFile {
  name: string;
  text: string;
  sha256: string;
  /** Read from the file's own records, not from the run. */
  lines: readonly PackageLine[];
}

export interface PayRunRef {
  id: string;
  /** The run's own totals; a file that differs is refused. */
  count: number;
  total: Fils;
}

export type SubmissionState = "recorded" | "queued" | "accepted";

export interface SubmissionRecord {
  reference: string;
  state: SubmissionState;
  channel: ChannelId;
  simulated: boolean;
}

export interface SubmitInput {
  /** Typed by the person who sent the file (channels that need it). */
  reference?: string;
}

/** The lifecycle's words, per line. */
export type LineState = "pending" | "accepted" | "paid" | "rejected";

export type ReasonCode = "" | "demo-rule" | "channel-said" | "no-funds";

/**
 * Funds confirmation: does the payer's account cover the file's total.
 * `unknown` is the honest answer of every channel that cannot see the
 * account (a person moves the file); nothing is assumed to be covered.
 */
export type FundsState = "unknown" | "confirmed" | "insufficient";

export interface FundsReport {
  state: FundsState;
  /** The total the answer is about. */
  total: Fils;
  /** True: the answer comes from the demo rule, not from an institution. */
  simulated: boolean;
}

export interface LineStatus {
  line: number;
  fils: Fils;
  state: LineState;
  /** Only for `rejected`: a code, never free text. */
  reason: ReasonCode;
}

export interface StatusReport {
  reference: string;
  /** True when every line is `paid` or `rejected`. */
  final: boolean;
  lines: readonly LineStatus[];
}

/**
 * The port. `status` is a function of the reference and the manifest
 * alone (a channel holds no memory between calls), so a request that
 * starts fresh, or a page that reloads, reads the same answer. There is
 * deliberately no `cancel`.
 */
export interface PaymentChannel {
  describe(): ChannelDescription;
  prepare(file: PayFile, run: PayRunRef): PaymentPackage;
  submit(pkg: PaymentPackage, input: SubmitInput):
    Promise<SubmissionRecord>;
  status(reference: string, manifest: PackageManifest):
    Promise<StatusReport>;
  /** A function of the manifest alone, like `status`. */
  funds(manifest: PackageManifest): Promise<FundsReport>;
  /**
   * The channel's result lines for a sent batch (salary file or
   * supplier batch), by reference, account and amount. Only a channel
   * that hears back has it; a person-moved file has none, and its result
   * is typed in. Read with `matchResult` (match.ts). Like `status`, a
   * function of its inputs alone.
   */
  results?(reference: string, sent: SentBatch):
    Promise<readonly BankResultLine[]>;
}

/** What is paid: the salary file or a supplier payment batch. */
export type PaymentPurpose = "salary" | "supplier";

/**
 * One payment as sent, the key the result is matched on: the line's
 * own reference, the payee's account and the amount in fils. The name
 * travels in the file only; it is never a match key.
 */
export interface SentLine {
  /** The line number in the sent file (or batch). */
  line: number;
  reference: string;
  /** The account as written in the file (no spaces). */
  account: string;
  fils: Fils;
}

export interface SentBatch {
  purpose: PaymentPurpose;
  /** The run's or the batch's own id. */
  batchId: string;
  /** The file layout the batch was written in (layouts.ts). */
  layoutId: string;
  lines: readonly SentLine[];
}

/** One line of a result as the channel sends it back. */
export interface BankResultLine {
  reference: string;
  account: string;
  fils: Fils;
  state: "paid" | "rejected";
  /** Rejected only: the channel's code, never free text. */
  code: string;
}

export type PaymentErrorCode =
  | "BAD_HASH" | "TOTALS_DIFFER" | "LINES_DIFFER" | "NEED_REFERENCE"
  | "BAD_REFERENCE" | "NOT_CONNECTED" | "BAD_SETTING" | "BAD_MANIFEST";

/** Why a channel refused; `code` is stable, the message is for logs. */
export class PaymentError extends Error {
  readonly code: PaymentErrorCode;
  constructor(code: PaymentErrorCode, message: string) {
    super(message);
    this.name = "PaymentError";
    this.code = code;
  }
}
