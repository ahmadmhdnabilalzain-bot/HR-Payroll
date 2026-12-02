/**
 * Universal document open (apps/web/src/docs). One vocabulary for any
 * document the product names: an id card, a contract, a payslip, a
 * receipt. Everything here is plain data so the access rules, the
 * masking and the port can be tested without a screen.
 */
export type DocKind =
  | "passport" | "residence-visa" | "emirates-id" | "labour-card"
  | "medical-insurance" | "trade-licence" | "establishment-card"
  | "vehicle-registration" | "vehicle-insurance"
  | "contract" | "certificate" | "photo" | "payslip" | "letter"
  | "esign" | "gov-letter" | "policy" | "receipt" | "request-file"
  | "quotation" | "invoice" | "pro-case" | "fine-notice" | "it-file";

/**
 * Who may open it, by what the document is: `id` (identity and
 * personal papers), `pay` (carries salary), `claim` (receipts and
 * claim files), `case` (PRO cases, fines, government letters),
 * `company` (the company's own licences), `policy` (for everyone),
 * `it` (IT files: access forms, device returns).
 */
export type DocClass = "id" | "pay" | "claim" | "case" | "company" |
  "policy" | "it";

export interface DocVersionRow {
  version: number;
  fileName: string;
  note: string;
  by: string | null;
  on: string | null;
  /** The end date this version carries, when it changed it. */
  expiresOn: string | null;
}

export interface DocLink { label: string; href: string }

export interface DocRecord {
  /** `<kind>/<subject>`: the route and the audit subject. */
  id: string;
  kind: DocKind;
  subject: string;
  title: string;
  cls: DocClass;
  holderId: string | null;
  holderName: string;
  fileName: string;
  /** Partly hidden, as the record keeps it; null for no number. */
  numberMasked: string | null;
  /** The fictional full number as the file reads; shown only after a
   * logged Show. */
  number: string | null;
  /** The number the record (the HR file) holds; may differ. */
  recordNumber: string | null;
  issuedOn: string | null;
  expiresOn: string | null;
  daysLeft: number | null;
  pages: number;
  /** Carries salary figures (Hide amounts masks them). */
  hasPay: boolean;
  /** Identity papers: the number stays partly hidden until Show. */
  sensitive: boolean;
  source: string;
  uploadedBy: string | null;
  uploadedOn: string | null;
  versions: DocVersionRow[];
  linked: DocLink[];
  /** The number on the file differs from the record's number. */
  mismatch: boolean;
  /** One line read from the file: type, number, end date. */
  summary: string;
  /** A letter not yet issued: its download is marked as a draft. */
  draft: boolean;
  /** A letter's one status word (the same as its list row), or null. */
  status: string | null;
  /** Label and value rows the sample page prints. */
  facts: [string, string][];
}

/** The viewer as the rules see them. */
export interface Viewer {
  role: "hr" | "gm" | "manager" | "employee" | "it";
  id: string;
  /** The chairman: the General manager's view, read only. */
  readOnly: boolean;
  /** People whose papers a line manager may open (their team). */
  teamIds: readonly string[];
}

/** One page of the sample file, drawn at runtime. */
export interface SamplePage { w: number; h: number; svg: string }

/** What the port hands back for one open. */
export interface OpenGrant {
  doc: DocRecord;
  mime: string;
  /** The drawn pages (demo). Empty for the real service: the viewer
   * then offers the signed address `url`. */
  pages: SamplePage[];
  /** A short-lived address; the demo's is a local one that lapses. */
  url: string;
  expiresAt: number;
}

export type OpenResult =
  | { ok: true; grant: OpenGrant }
  | { ok: false; reason: "denied" | "missing"; title: string };
