/**
 * Pre-boarding pack (B3-P1). Pure logic: no clock, no storage, no
 * randomness except the injected token source. Every function takes
 * `today` (an ISO date, YYYY-MM-DD) so the demo clock stays in main.tsx.
 *
 * Privacy rule: the joiner's view is built by `joinerView`, which copies
 * an explicit allow-list of fields. It never carries pay, salary or any
 * other person's data, so a new field on the pack cannot leak by default.
 */

export const DOC_KINDS = [
  "passport",
  "visa-page",
  "emirates-id",
  "photo",
  "certificate",
  "bank-letter",
] as const;
export type DocKind = (typeof DOC_KINDS)[number];

export type DocState = "missing" | "uploaded" | "verified" | "rejected";

export interface DocRecord {
  kind: DocKind;
  state: DocState;
  fileName: string | null;
  /** Set when HR rejects; the joiner sees it and re-uploads. */
  reason: string | null;
  by: string | null;
  on: string | null;
}

export interface PersonalDetails {
  legalName: string;
  preferredName: string;
  dateOfBirth: string;
  mobile: string;
  personalEmail: string;
  homeAddress: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
  bankName: string;
  accountHolderName: string;
  /** The last four digits of the IBAN. The full number is never kept. */
  ibanLast4: string;
}

export interface PlanItem {
  day: number;
  title: string;
  where: string;
}

export interface PrePack {
  id: string;
  joinerId: string;
  /** Start date of the job, ISO. */
  startDate: string;
  /** Link stops working after this date (ISO). */
  expiresOn: string;
  /** Only the hash of the link token is stored, never the token. */
  tokenHash: string;
  revoked: boolean;
  personal: PersonalDetails | null;
  docs: Record<DocKind, DocRecord>;
  /** The contract and policies the joiner has typed-name signed. */
  signedDocIds: string[];
  /** Required document ids to sign, from the template. */
  signDocIds: string[];
  plan: PlanItem[];
  reminders: { on: string; by: string; note: string }[];
  /** Set once HR creates the employee record from a complete pack. */
  dayOne: DayOneStamp | null;
}

export interface DayOneRecord {
  employeeFrom: string;
  legalName: string;
  preferredName: string;
  dateOfBirth: string;
  mobile: string;
  personalEmail: string;
  homeAddress: string;
  emergencyContact: { name: string; phone: string };
  documentIds: Record<string, string>;
  signedDocIds: string[];
}

export interface DayOneStamp {
  on: string;
  by: string;
  record: DayOneRecord;
}

export interface PackTemplate {
  /** Document kinds required on top of the core set. */
  extraDocs: DocKind[];
  /** Documents the joiner must read and sign. */
  signDocIds: string[];
  plan: PlanItem[];
}

const CORE: DocKind[] = ["passport", "visa-page", "emirates-id", "photo"];

/**
 * Required papers come from a template per job or nationality. The
 * caller passes the resolved template; `templateFor` resolves it.
 */
export function templateFor(input: {
  jobFamily: string;
  nationality: string;
}): PackTemplate {
  const extra: DocKind[] = ["bank-letter"];
  if (input.jobFamily === "clinical") extra.push("certificate");
  return {
    extraDocs: extra,
    signDocIds: ["contract", "code-of-conduct", "data-policy"],
    plan: [
      { day: 1, title: "Badge and welcome", where: "Reception, ground floor" },
      { day: 1, title: "Systems set-up", where: "IT desk" },
      { day: 2, title: "Team introductions", where: "Team area" },
      { day: 5, title: "First-week review", where: "Your manager" },
    ],
  };
}

export function requiredKinds(t: PackTemplate): DocKind[] {
  return [...CORE, ...t.extraDocs];
}

function emptyDoc(kind: DocKind): DocRecord {
  return {
    kind, state: "missing", fileName: null, reason: null, by: null, on: null,
  };
}

export function newPack(input: {
  id: string;
  joinerId: string;
  startDate: string;
  expiresOn: string;
  tokenHash: string;
  template: PackTemplate;
}): PrePack {
  const docs = {} as Record<DocKind, DocRecord>;
  for (const k of DOC_KINDS) docs[k] = emptyDoc(k);
  return {
    id: input.id,
    joinerId: input.joinerId,
    startDate: input.startDate,
    expiresOn: input.expiresOn,
    tokenHash: input.tokenHash,
    revoked: false,
    personal: null,
    docs,
    signedDocIds: [],
    signDocIds: [...input.template.signDocIds],
    plan: [...input.template.plan],
    reminders: [],
    dayOne: null,
  };
}

export function isExpired(pack: PrePack, today: string): boolean {
  return today > pack.expiresOn;
}

/** The link works only if it is not revoked and not expired. */
export function linkLive(pack: PrePack, today: string): boolean {
  return !pack.revoked && !isExpired(pack, today);
}

export function uploadDoc(
  pack: PrePack,
  kind: DocKind,
  fileName: string,
  on: string,
): PrePack {
  if (fileName.trim() === "") throw new Error("file name required");
  return {
    ...pack,
    docs: {
      ...pack.docs,
      [kind]: {
        kind, state: "uploaded", fileName, reason: null, by: null, on,
      },
    },
  };
}

/** HR verifies an uploaded document. Only uploaded papers can be verified. */
export function verifyDoc(
  pack: PrePack,
  kind: DocKind,
  by: string,
  on: string,
): PrePack {
  const cur = pack.docs[kind];
  if (cur.state !== "uploaded") throw new Error("nothing to verify");
  return {
    ...pack,
    docs: { ...pack.docs, [kind]: { ...cur, state: "verified", by, on } },
  };
}

/** HR rejects an uploaded document. A reason is required. */
export function rejectDoc(
  pack: PrePack,
  kind: DocKind,
  by: string,
  on: string,
  reason: string,
): PrePack {
  if (reason.trim() === "") throw new Error("reason required");
  const cur = pack.docs[kind];
  if (cur.state !== "uploaded") throw new Error("nothing to reject");
  return {
    ...pack,
    docs: {
      ...pack.docs,
      [kind]: { ...cur, state: "rejected", reason, by, on },
    },
  };
}

/**
 * The last four digits of an IBAN. The full number is typed once and
 * never stored: only this tail is kept. Throws unless the number has the
 * IBAN shape and its last four characters are digits.
 */
export function ibanLast4(iban: string): string {
  const clean = iban.replace(/\s+/g, "").toUpperCase();
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{8,30}$/.test(clean)) {
    throw new Error("iban invalid");
  }
  const tail = clean.slice(-4);
  if (!/^\d{4}$/.test(tail)) throw new Error("iban invalid");
  return tail;
}

/** Throws unless every required personal field is filled. */
export function checkPersonal(details: PersonalDetails): void {
  const required: (keyof PersonalDetails)[] = [
    "legalName", "dateOfBirth", "mobile", "personalEmail",
    "emergencyContactName", "emergencyContactPhone", "bankName",
    "accountHolderName",
  ];
  for (const k of required) {
    if (details[k].trim() === "") throw new Error(`${k} required`);
  }
  if (!/^\d{4}$/.test(details.ibanLast4)) throw new Error("iban invalid");
}

export function savePersonal(
  pack: PrePack,
  details: PersonalDetails,
): PrePack {
  checkPersonal(details);
  return { ...pack, personal: { ...details } };
}

export function signDoc(pack: PrePack, docId: string): PrePack {
  if (!pack.signDocIds.includes(docId)) throw new Error("not a sign document");
  if (pack.signedDocIds.includes(docId)) return pack;
  return { ...pack, signedDocIds: [...pack.signedDocIds, docId] };
}

export function remind(
  pack: PrePack,
  by: string,
  on: string,
  note: string,
): PrePack {
  return { ...pack, reminders: [...pack.reminders, { on, by, note }] };
}

export interface Progress {
  required: number;
  done: number;
  /** Missing, rejected or not yet verified papers, in order. */
  open: { kind: DocKind; why: "missing" | "rejected" | "to-verify" }[];
  personalDone: boolean;
  signsDone: number;
  signsTotal: number;
  complete: boolean;
}

export function progressOf(pack: PrePack, template: PackTemplate): Progress {
  const req = requiredKinds(template);
  const open: Progress["open"] = [];
  let done = 0;
  for (const k of req) {
    const s = pack.docs[k].state;
    if (s === "verified") done += 1;
    else if (s === "rejected") open.push({ kind: k, why: "rejected" });
    else if (s === "uploaded") open.push({ kind: k, why: "to-verify" });
    else open.push({ kind: k, why: "missing" });
  }
  const personalDone = pack.personal !== null;
  const signsDone = pack.signedDocIds.length;
  const signsTotal = pack.signDocIds.length;
  const complete =
    open.length === 0 && personalDone && signsDone === signsTotal;
  return {
    required: req.length,
    done,
    open,
    personalDone,
    signsDone,
    signsTotal,
    complete,
  };
}

/**
 * Day one: the joiner's data becomes the employee record. Only callable
 * once the pack is complete, so nothing is typed twice and nothing
 * half-finished reaches the record.
 */
export function dayOneRecord(
  pack: PrePack,
  template: PackTemplate,
): DayOneRecord {
  const pr = progressOf(pack, template);
  if (!pr.complete || pack.personal === null) {
    throw new Error("pre-boarding not complete");
  }
  const p = pack.personal;
  const documentIds: Record<string, string> = {};
  for (const k of requiredKinds(template)) {
    documentIds[k] = pack.docs[k].fileName ?? "";
  }
  return {
    employeeFrom: pack.startDate,
    legalName: p.legalName,
    preferredName: p.preferredName,
    dateOfBirth: p.dateOfBirth,
    mobile: p.mobile,
    personalEmail: p.personalEmail,
    homeAddress: p.homeAddress,
    emergencyContact: {
      name: p.emergencyContactName,
      phone: p.emergencyContactPhone,
    },
    documentIds,
    signedDocIds: [...pack.signedDocIds],
  };
}

/**
 * HR creates the employee record from a complete pack, once. The bank
 * details are not part of the record (see dayOneRecord).
 */
export function createDayOne(
  pack: PrePack,
  template: PackTemplate,
  by: string,
  on: string,
): PrePack {
  if (pack.revoked) throw new Error("link stopped");
  if (pack.dayOne !== null) throw new Error("record already created");
  const record = dayOneRecord(pack, template);
  return { ...pack, dayOne: { on, by, record } };
}

/** What the joiner's private link may show. Allow-list only. */
export interface JoinerView {
  startDate: string;
  expiresOn: string;
  /** The joiner's own name, and the HR contact for day one. */
  joinerName: string;
  contact: { name: string; role: string };
  personal: PersonalDetails | null;
  docs: { kind: DocKind; state: DocState; reason: string | null }[];
  signDocIds: string[];
  signedDocIds: string[];
  plan: PlanItem[];
  progress: { done: number; required: number };
}

export function joinerView(
  pack: PrePack,
  template: PackTemplate,
  ctx: { joinerName: string; contact: { name: string; role: string } },
): JoinerView {
  const pr = progressOf(pack, template);
  return {
    startDate: pack.startDate,
    expiresOn: pack.expiresOn,
    joinerName: ctx.joinerName,
    contact: { ...ctx.contact },
    personal: pack.personal ? { ...pack.personal } : null,
    docs: requiredKinds(template).map((k) => ({
      kind: k,
      state: pack.docs[k].state,
      reason: pack.docs[k].reason,
    })),
    signDocIds: [...pack.signDocIds],
    signedDocIds: [...pack.signedDocIds],
    plan: [...pack.plan],
    progress: { done: pr.done, required: pr.required },
  };
}
