/**
 * The demo's file drop: a scheduled report can be delivered to a bank's
 * own file server. This module is a pure model of that step, for the
 * demo only. Nothing leaves the process: there is no network, no real
 * SFTP and no file system. Every host is fictional.
 */
export interface Destination {
  id: string;
  name: string;
  /** A fictional demo host, always under the .demo.invalid suffix. */
  host: string;
  /** An absolute path on the demo server. */
  path: string;
  /** A label for the key used, such as "Demo key 1". Never a secret. */
  keyRef: string;
  encrypt: boolean;
  /** A file name pattern built from {report} {date} {seq} {ext}. */
  namePattern: string;
}

export type ProblemCode =
  | "host-not-demo"
  | "path-invalid"
  | "keyref-invalid"
  | "pattern-invalid";

export type ProblemField = "host" | "path" | "keyRef" | "namePattern";

export interface Problem {
  code: ProblemCode;
  field: ProblemField;
}

export type NameResult =
  | { ok: true; name: string }
  | { ok: false; problems: Problem[] };

export interface FileVars {
  /** The report's title, in plain words (it is cleaned for file names). */
  report: string;
  /** An ISO date, yyyy-mm-dd, passed in by the caller. */
  date: string;
  /** A sequence number from 0 to 999; written with three digits. */
  seq: number;
  /** The file type without a dot, such as "pdf" or "csv". */
  ext: string;
}

export type Outcome = "delivered" | "failed";

export type FailReason = "connect-refused" | "write-refused";

/** One line in the delivery log. Times are passed in, never read. */
export interface DeliveryEvent {
  at: string;
  destinationId: string;
  fileName: string;
  bytes: number;
  outcome: Outcome;
  reason: "" | FailReason;
  encrypted?: true;
}

export interface Bilingual {
  en: string;
  ar: string;
}

/** A failure alert for the in-app inbox. Nothing is emailed. */
export interface InboxNote {
  id: string;
  level: "alert";
  at: string;
  destinationId: string;
  title: Bilingual;
  body: Bilingual;
}

export interface FileToDeliver {
  name: string;
  bytes: number;
  /** When the file was made, on the demo clock. */
  at: string;
}

/** Where a demo delivery is made to fail: never, at connect, or at write. */
export type FailAt = "none" | "connect" | "write";

export interface DeliveryResult {
  outcome: Outcome;
  log: DeliveryEvent;
  inboxNote?: InboxNote;
}

/** A file as the demo server lists it: only delivered files appear. */
export interface ServerListing {
  name: string;
  bytes: number;
  destinationId: string;
  at: string;
}

export const TOKENS = ["report", "date", "seq", "ext"] as const;

export const DEMO_SUFFIX = ".demo.invalid";
export const MAX_HOST = 253;
export const MAX_PATH = 120;
export const MAX_NAME = 80;
export const MAX_KEYREF = 40;
