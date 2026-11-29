import { addDays } from "@payroll/engine";
import { AS_OF } from "./calendar";
import { expiryFeed, type ExpiryKind, type ExpiryRow } from "./wpe-expiry";
import type { DemoCompany } from "./types";

/**
 * The PRO desk: the external Public Relations Officer who handles
 * government paperwork for papers that end (visa, Emirates ID, labour
 * card, medical cover, passport, the company's licences). FICTIONAL:
 * every firm, name and address below is invented, on the reserved
 * ".example" domain. Nothing here holds pay, a bank account or a full
 * ID number: a case package is built from these lists and the masked
 * feed only.
 */

export interface ProCompany {
  id: string;
  name: string;
  contactName: string;
  email: string;
  phone: string;
  /** The papers this firm takes (used to suggest a PRO). */
  handles: readonly ExpiryKind[];
}

const PERSON: readonly ExpiryKind[] = ["residence-visa", "labour-card",
  "emirates-id", "passport", "medical-insurance"];

export const PRO_DIRECTORY: readonly ProCompany[] = [
  { id: "pro-gulf-gate", name: "Gulf Gate Document Services",
    contactName: "Hamdan Karim", email: "cases@gulfgate-docs.example",
    phone: "+971 2 555 0142",
    handles: [...PERSON, "establishment-card"] },
  { id: "pro-al-noor", name: "Al Noor Business Setup",
    contactName: "Salma Rahim", email: "desk@alnoor-setup.example",
    phone: "+971 2 555 0177",
    handles: ["trade-licence", "establishment-card", "labour-card"] },
  { id: "pro-meridian", name: "Meridian Cover Brokers",
    contactName: "Idris Farouk", email: "claims@meridian-cover.example",
    phone: "+971 2 555 0113",
    handles: ["medical-insurance", "emirates-id"] },
];

export const DEFAULT_PRO_ID = "pro-gulf-gate";

/** The firm to suggest for a paper: the assigned one when it takes it. */
export function suggestPro(kind: ExpiryKind, assignedId: string)
  : ProCompany {
  const assigned = PRO_DIRECTORY.find((p) => p.id === assignedId);
  if (assigned?.handles.includes(kind) === true) return assigned;
  return PRO_DIRECTORY.find((p) => p.handles.includes(kind))
    ?? PRO_DIRECTORY[0]!;
}

export const PRO_REQUEST_TYPE: Record<ExpiryKind, string> = {
  "residence-visa": "Residence visa renewal",
  "labour-card": "Labour card renewal",
  "emirates-id": "Emirates ID renewal",
  passport: "Passport renewal support",
  "medical-insurance": "Medical insurance renewal",
  "trade-licence": "Trade licence renewal",
  "establishment-card": "Establishment card renewal",
  "vehicle-registration": "Vehicle registration renewal",
  "vehicle-insurance": "Vehicle insurance renewal",
  "regulated-role": "Role record renewal" };

/** Years a paper runs for, to work an issue date back from its end. */
const VALID_YEARS: Record<ExpiryKind, number> = { "residence-visa": 2,
  "labour-card": 2, "emirates-id": 2, passport: 10, "medical-insurance": 1,
  "trade-licence": 1, "establishment-card": 1, "vehicle-registration": 1,
  "vehicle-insurance": 1, "regulated-role": 2 };

/** A sample issue date: the end date minus the usual validity. */
export function issueDateOf(row: Pick<ExpiryRow, "kind" | "expiresOn">)
  : string {
  const [y = "2026", m = "01", d = "01"] = row.expiresOn.split("-");
  const day = m === "02" && d === "29" ? "28" : d;
  return `${Number(y) - VALID_YEARS[row.kind]}-${m}-${day}`;
}

export type ProUrgency = "urgent" | "high" | "normal" | "planned";

export const PRO_URGENCY_WORD: Record<ProUrgency, string> = {
  urgent: "Urgent: already expired", high: "High: within 30 days",
  normal: "Normal: within 60 days", planned: "Planned" };

export const urgencyOf = (daysLeft: number): ProUrgency => daysLeft < 0
  ? "urgent" : daysLeft <= 30 ? "high" : daysLeft <= 60 ? "normal"
    : "planned";

/** The date HR asks the PRO to finish by: a week out when expired, else
 * a week before the end, never sooner than three days from today. */
export function deadlineAsked(daysLeft: number, expiresOn: string,
  today: string = AS_OF): string {
  if (daysLeft < 0) return addDays(today, 7);
  const want = addDays(expiresOn, -7);
  const floor = addDays(today, 3);
  return want < floor ? floor : want;
}

// Required documents ------------------------------------------------

/** Where we know a document is on file from. */
type Source = ExpiryKind | "contract" | "photo" | "fresh" | "company"
  | "cover";

interface Need { id: string; label: string; source: Source }

const need = (id: string, label: string, source: Source): Need =>
  ({ id, label, source });

const PASSPORT = need("passport-copy", "Passport copy", "passport");
const EID = need("eid-copy", "Emirates ID copy", "emirates-id");
const VISA = need("visa-copy", "Residence visa copy", "residence-visa");
const PHOTO = need("photo", "Photograph on white background", "photo");
const CONTRACT = need("contract", "Employment contract copy", "contract");
const LETTER = need("auth-letter", "Authorisation letter to the PRO",
  "fresh");

/** What a person's paper needs, by kind. */
const FOR_PERSON: Record<ExpiryKind, readonly Need[]> = {
  "residence-visa": [PASSPORT, EID, PHOTO,
    need("medical-fitness", "Medical fitness result", "fresh"), CONTRACT,
    need("insurance-card", "Medical insurance card", "cover")],
  "labour-card": [CONTRACT, PASSPORT, VISA,
    need("establishment", "Establishment card copy", "company")],
  "emirates-id": [PASSPORT, VISA, PHOTO,
    need("eid-previous", "Previous Emirates ID copy", "emirates-id")],
  passport: [need("passport-old", "Current passport copy", "passport"),
    PHOTO, need("embassy-form", "Embassy application form", "fresh"),
    LETTER],
  "medical-insurance": [EID, PASSPORT,
    need("insurance-prev", "Previous insurance card", "cover"),
    need("member-form", "Member details form", "fresh")],
  "trade-licence": [], "establishment-card": [],
  "vehicle-registration": [], "vehicle-insurance": [],
  "regulated-role": [],
};

/** What a company paper needs, by kind. */
const FOR_COMPANY: Record<ExpiryKind, readonly Need[]> = {
  "trade-licence": [need("licence-old", "Current trade licence copy",
    "trade-licence"), need("lease", "Office lease contract", "company"),
  need("resolution", "Owners' resolution", "company"), LETTER],
  "establishment-card": [need("licence-copy", "Trade licence copy",
    "trade-licence"), need("lease", "Office lease contract", "company"),
  LETTER],
  "medical-insurance": [need("policy", "Policy schedule", "company"),
    need("census", "Member list for the new term", "fresh"),
    need("licence-copy", "Trade licence copy", "trade-licence"), LETTER],
  "vehicle-registration": [need("mulkiya-old", "Current registration card",
    "company"), need("vehicle-insurance", "Valid insurance certificate",
    "company"), need("inspection", "Vehicle test certificate", "fresh"),
  LETTER],
  "vehicle-insurance": [need("policy", "Policy schedule", "company"),
    need("mulkiya-copy", "Registration card copy", "company"), LETTER],
  "residence-visa": [], "labour-card": [], "emirates-id": [],
  passport: [], "regulated-role": [],
};

export interface RequiredDoc {
  id: string;
  label: string;
  onFile: boolean;
  /** The file attached from the record, when on file. */
  file: { name: string; size: string } | null;
}

const hash = (s: string): number => {
  let h = 5381;
  for (let i = 0; i < s.length; i += 1) h = (h * 33 + s.charCodeAt(i)) % 1e9;
  return h;
};

/**
 * The checklist for a paper: each document, whether the record already
 * holds it (then it is attached with no one choosing a file) and which
 * are missing. Deterministic: the same row gives the same list.
 */
export function requiredDocuments(c: DemoCompany, row: ExpiryRow)
  : RequiredDoc[] {
  const feed = expiryFeed(c);
  const list = (row.employeeId === null ? FOR_COMPANY : FOR_PERSON)[row.kind];
  return list.map((n): RequiredDoc => {
    const has = (k: ExpiryKind): boolean => feed.some((r) =>
      r.kind === k && r.employeeId === row.employeeId);
    const onFile = n.source === "fresh" ? false
      : n.source === "photo" ? hash(`${row.employeeId}`) % 3 !== 0
        : n.source === "contract" || n.source === "company"
          || n.source === "cover" ? true : has(n.source);
    const size = `${120 + hash(`${row.id}${n.id}`) % 380} kB`;
    return { id: n.id, label: n.label, onFile,
      file: onFile ? { name: `${n.id}-${row.id}.pdf`, size } : null };
  });
}

// Case flow ----------------------------------------------------------

export type ProStep = "shared" | "seen" | "quoted" | "signed-off" |
  "in-progress" | "returned" | "closed";

export const PRO_STEPS: readonly ProStep[] = ["shared", "seen", "quoted",
  "signed-off", "in-progress", "returned", "closed"];

export const PRO_STEP_WORD: Record<ProStep, string> = {
  shared: "Shared", seen: "Seen by PRO", quoted: "Quotation received",
  "signed-off": "Quotation signed off", "in-progress": "In progress",
  returned: "Documents returned", closed: "Closed" };

export type ProAskKind = "missing-document" | "authorisation-letter" |
  "payment-advance";

export const PRO_ASK_WORD: Record<ProAskKind, string> = {
  "missing-document": "A missing document",
  "authorisation-letter": "An authorisation letter",
  "payment-advance": "A payment advance" };

export const PRO_FEE_KINDS = ["government", "service", "typing"] as const;
export type ProFeeKind = typeof PRO_FEE_KINDS[number];

export const PRO_FEE_WORD: Record<ProFeeKind, string> = {
  government: "Government fees", service: "Service fee",
  typing: "Typing and delivery" };

/** Indicative total for a paper, in fils, to flag a high quotation.
 * Sample figures for the demo only. */
export const PRO_FEE_RANGE: Record<ExpiryKind, bigint> = {
  "residence-visa": 450000n, "labour-card": 280000n,
  "emirates-id": 120000n, passport: 150000n,
  "medical-insurance": 180000n, "trade-licence": 900000n,
  "establishment-card": 300000n, "vehicle-registration": 80000n,
  "vehicle-insurance": 250000n, "regulated-role": 100000n };

/** Over a quarter above the range reads as high. */
export const isHighQuote = (kind: ExpiryKind, total: bigint): boolean =>
  total * 4n > PRO_FEE_RANGE[kind] * 5n;

/** A short token for the link, from the row and the case number. */
export function proToken(rowId: string, seq: number): string {
  const h = hash(`${rowId}#${seq}`).toString(36).padStart(6, "0");
  return `c${seq}-${h}`;
}

export const proReference = (seq: number): string =>
  `PRO-2026-${String(seq).padStart(4, "0")}`;

export const PRO_NOTE = "Demo: no email leaves this browser";
