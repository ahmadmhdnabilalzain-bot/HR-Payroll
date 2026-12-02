import type { ExpiryRow } from "../demo/data/expiry-types";
import type { DemoData } from "../demo/data/types";
import type { DemoState } from "../demo/state";
import { hrefOf } from "../demo/route";
import { formatMoney } from "../i18n/format";
import { itemHref } from "../item/href";
import { FILES_TYPE, KIND_LIST, KINDS } from "./kinds";
import { docHref, splitSubject } from "./href";
import { letterRows } from "../people/papers/model";
import {
  isDraftLetter,
  LETTER_WORD,
} from "../people/papers/letter-status";
import {
  birthDate, fictionalNumber, hash, longDate, yearsBefore,
} from "./facts";
import type {
  DocKind, DocLink, DocRecord, DocVersionRow,
} from "./types";

export interface DocCtx { d: DemoData; s: DemoState }

const FEED_KINDS: readonly DocKind[] = ["passport", "residence-visa",
  "emirates-id", "labour-card", "medical-insurance", "trade-licence",
  "establishment-card", "vehicle-registration", "vehicle-insurance"];

/** Years a paper of this kind runs for (to work out its issue date). */
const TERM: Partial<Record<DocKind, number>> = { passport: 10,
  "residence-visa": 2, "emirates-id": 2, "labour-card": 2,
  "medical-insurance": 1, "trade-licence": 1, "establishment-card": 1,
  "vehicle-registration": 1, "vehicle-insurance": 1 };

const FEEDS = new WeakMap<DemoData, ExpiryRow[]>();
/** The expiry feed, worked out once per company state. */
export function feedOf(d: DemoData): ExpiryRow[] {
  const hit = FEEDS.get(d);
  if (hit !== undefined) return hit;
  const rows = d.expiry.feed();
  FEEDS.set(d, rows);
  return rows;
}

/** The link that opens an expiry-feed paper, or null. */
export function docLinkOf(d: DemoData, rowId: string): string | null {
  const r = feedOf(d).find((x) => x.id === rowId);
  return r === undefined || r.kind === "regulated-role" ? null
    : docHref(r.kind, r.id);
}

/** The feed row (and so the document) of a person's paper. */
export function rowIdFor(d: DemoData, employeeId: string,
  kind: DocKind): string | null {
  return feedOf(d).find((r) => r.employeeId === employeeId &&
    r.kind === kind)?.id ?? null;
}

const slug = (t: string): string => t.toLowerCase()
  .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

function blank(kind: DocKind, subject: string): DocRecord {
  const m = KINDS[kind];
  return { id: `${kind}/${subject}`, kind, subject, title: m.title,
    cls: m.cls, holderId: null, holderName: "", fileName: "",
    numberMasked: null, number: null, recordNumber: null,
    issuedOn: null, expiresOn: null, daysLeft: null, pages: m.pages,
    hasPay: m.pay === true, sensitive: m.sensitive === true,
    source: "", uploadedBy: null, uploadedOn: null, versions: [],
    linked: [], mismatch: false, summary: "", facts: [], draft: false,
    status: null };
}

/** The passport the demo shows with a number that differs from the
 * record: the second passport row by id (one fixed, named scenario). */
export function mismatchId(d: DemoData): string | null {
  const rows = feedOf(d).filter((r) => r.kind === "passport" &&
    r.employeeId !== null).sort((a, b) => a.id.localeCompare(b.id));
  return rows[1]?.id ?? null;
}

function versionsOf(c: DocCtx, r: DocRecord): DocVersionRow[] {
  const first: DocVersionRow = { version: 1, fileName: r.fileName,
    note: "On file before the demo began", by: null, on: null,
    expiresOn: null };
  const added = c.s.docAdded.filter((x) => x.docId === r.id).map((x) => ({
    version: x.version, fileName: x.fileName, note: x.note, by: x.by,
    on: x.on, expiresOn: x.expiresOn }));
  const type = FILES_TYPE[r.kind];
  const files = type === undefined || r.holderId === null ? []
    : c.s.uploads.filter((u) => u.employeeId === r.holderId &&
      u.docType === type).map((u) => ({ version: u.version,
      fileName: u.fileName, note: u.note, by: u.by, on: u.on,
      expiresOn: null }));
  const all = [first, ...files, ...added];
  return all.map((v, i) => ({ ...v, version: i + 1 }));
}

function finish(c: DocCtx, r: DocRecord): DocRecord {
  const latest = c.s.docAdded.filter((x) => x.docId === r.id &&
    x.expiresOn !== null).at(-1);
  const expiresOn = latest?.expiresOn ?? r.expiresOn;
  const asOf = c.d.expiry.asOf;
  const daysLeft = expiresOn === null ? null
    : Math.round((Date.parse(expiresOn) - Date.parse(asOf)) / 86400000);
  const out = { ...r, expiresOn, daysLeft,
    fileName: r.fileName || `${slug(r.title)}-${slug(r.holderName)}-` +
      "sample.png" };
  out.versions = versionsOf(c, out);
  const last = out.versions.at(-1);
  if (last !== undefined && last.by !== null) {
    out.uploadedBy = last.by;
    out.uploadedOn = last.on;
    out.source = out.versions.length > 1 ? "New version added in the app"
      : out.source;
  }
  const bits = [out.title, out.numberMasked === null ? null
    : `number ${out.numberMasked}`, out.expiresOn === null ? null
    : `ends ${longDate(out.expiresOn)}`].filter((x) => x !== null);
  out.summary = out.summary || bits.join(", ");
  if (out.daysLeft !== null) out.facts = out.facts.map((f) =>
    f[0] === "Date of expiry" || f[0] === "Valid until" ||
    f[0] === "Expires" ? [f[0], longDate(out.expiresOn ?? "")] : f);
  return out;
}

function person(c: DocCtx, id: string) {
  const p = c.d.people.person(id);
  return p === null || p.status === "left" ? null : p;
}

function feedDoc(c: DocCtx, kind: DocKind, subject: string):
  DocRecord | null {
  // A feed row that is no paper (an insurer's regulated role) has no
  // document kind: it is on the expiry list, never in the finder.
  if (!FEED_KINDS.includes(kind)) return null;
  const row = feedOf(c.d).find((r) => r.id === subject &&
    r.kind === kind);
  if (row === undefined) return null;
  const r = blank(kind, subject);
  const p = row.employeeId === null ? null : person(c, row.employeeId);
  r.holderId = row.employeeId;
  r.holderName = row.holderName;
  r.numberMasked = row.numberMasked;
  const base = row.employeeId !== null && kind === "emirates-id"
    ? c.d.people.emiratesIdFull(row.employeeId) : null;
  r.recordNumber = base ?? fictionalNumber(row.numberMasked, subject);
  const odd = mismatchId(c.d) === subject;
  r.number = odd ? r.recordNumber.slice(0, -1) +
    String((Number(r.recordNumber.slice(-1)) + 1) % 10)
    : r.recordNumber;
  r.mismatch = odd && r.number !== r.recordNumber;
  r.expiresOn = row.expiresOn;
  r.issuedOn = yearsBefore(row.expiresOn, TERM[kind] ?? 1);
  r.source = "On file before the demo began";
  const co = c.d.companyName.en;
  r.facts = [["Name", row.holderName], ["Number", r.number],
    ["Nationality", p?.nationality ?? ""],
    ["Job title", p?.role.en ?? ""], ["Employer", co],
    ["Date of issue", longDate(r.issuedOn)],
    ["Date of expiry", longDate(row.expiresOn)]];
  if (p !== null) r.facts.push(["Staff number", p.number],
    ["Date of birth", birthDate(p.number)]);
  r.linked = [{ label: "Expiry item", href: itemHref("expiry", row.id) }];
  if (row.renewalCase !== null) r.linked.push({ label: "Renewal case",
    href: hrefOf("people", "papers", "visas", row.renewalCase) });
  if (row.employeeId !== null) r.linked.push({ label: "Holder",
    href: hrefOf("people", row.employeeId) });
  return finish(c, r);
}

function personDoc(c: DocCtx, kind: DocKind, subject: string):
  DocRecord | null {
  const p = person(c, subject);
  if (p === null) return null;
  if (kind === "certificate" && hash(p.id) % 2 !== 0) return null;
  const r = blank(kind, subject);
  r.holderId = p.id;
  r.holderName = p.name.en;
  r.issuedOn = p.joinedOn;
  r.facts = [["Name", p.name.en], ["Staff number", p.number],
    ["Job title", p.role.en], ["Department", p.department.en],
    ["Employer", c.d.companyName.en], ["Start date", longDate(p.joinedOn)],
    ["Nationality", p.nationality]];
  r.linked = [{ label: "Employee profile", href: hrefOf("people", p.id) }];
  r.source = kind === "photo" ? "Taken at joining" : "Added at joining";
  if (kind === "contract") {
    r.number = `CT-${p.number}`;
    r.numberMasked = r.number;
    const slip = c.d.people.payslip(p.id);
    if (slip !== null) r.facts.push(["Monthly pay",
      formatMoney(slip.grossFils, "en")]);
    r.summary = `Employment contract ${r.number}, from ` +
      longDate(p.joinedOn);
  }
  if (kind === "certificate") {
    r.title = "Degree certificate";
    r.facts.push(["Awarded for", "Bachelor degree (sample)"]);
  }
  return finish(c, r);
}

function payslipDoc(c: DocCtx, subject: string): DocRecord | null {
  const p = person(c, subject);
  const slip = p === null ? null : c.d.people.payslip(subject);
  if (p === null || slip === null) return null;
  const r = blank("payslip", subject);
  r.title = `Payslip, ${new Intl.DateTimeFormat("en", { timeZone:
    "UTC", month: "long", year: "numeric" }).format(new Date(
    `${slip.month}-01T00:00:00Z`))}`;
  r.holderId = p.id;
  r.holderName = p.name.en;
  r.issuedOn = slip.payEnd;
  r.source = "Issued by payroll";
  r.facts = [["Name", p.name.en], ["Staff number", p.number],
    ["Month", slip.month], ["Gross pay", formatMoney(slip.grossFils, "en")],
    ["Deductions", formatMoney(slip.deductionsFils, "en")],
    ["Net pay", formatMoney(slip.netFils, "en")]];
  r.linked = [{ label: "Payslip page", href:
    hrefOf("people", p.id, "payslip") }];
  r.summary = `Payslip for ${slip.month}, net pay ` +
    formatMoney(slip.netFils, "en");
  return finish(c, r);
}

function paperDoc(c: DocCtx, kind: DocKind, subject: string):
  DocRecord | null {
  const r = blank(kind, subject);
  if (kind === "letter") {
    // The letter's status is the one the Letters list shows: every
    // field below is read from it, never from the seed's own base.
    const l = letterRows(c.d, c.s).find((x) => x.id === subject &&
      x.askId === null);
    /* A leaver's letters (an experience letter) stay open. */
    const p = l === undefined ? null : c.d.people.person(l.employeeId);
    if (l === undefined || p === null) return null;
    r.title = `Letter, ${l.kind.replace(/-/g, " ")}`;
    r.cls = l.kind === "salary-certificate" ? "pay" : "id";
    r.hasPay = l.kind === "salary-certificate";
    r.holderId = p.id; r.holderName = p.name.en;
    r.number = l.reference; r.numberMasked = l.reference;
    // The issue date exists only once issued; the request date is not it.
    r.issuedOn = l.issuedOn;
    r.status = LETTER_WORD[l.status];
    r.draft = isDraftLetter(l.status);
    const waitsFor = c.d.people.person(l.signerId)?.name.en ?? "";
    r.source = l.status === "issued" ? "Issued in the app"
      : l.status === "for-signature" ? `Waiting for ${waitsFor}`
        : l.status === "signed" ? "Signed, not yet issued"
          : l.status === "withdrawn" ? "Withdrawn, not issued"
            : "Draft, not yet issued";
    r.facts = [["To", l.addressee], ["Purpose", l.purpose],
      ["Reference", l.reference], ["Employee", p.name.en]];
    if (l.monthlySalary !== null) r.facts.push(["Monthly salary",
      formatMoney(l.monthlySalary, "en")]);
    r.linked = [{ label: "Letter record", href:
      hrefOf("people", "papers", "letters", l.id) }, { label:
      "Letters list", href: hrefOf("people", "papers", "letters") }];
    return finish(c, r);
  }
  if (kind === "esign") {
    const x = c.d.esign.docs().find((y) => y.id === subject);
    if (x === undefined) return null;
    const p = person(c, x.subjectId);
    r.title = x.title; r.holderId = p?.id ?? null;
    // A paper that states salary is a pay paper (the team's manager
    // does not open it; Hide amounts masks it).
    r.hasPay = /AED\s*\d|salary/i.test(`${x.title} ${x.lines.join(" ")}`);
    if (r.hasPay) r.cls = "pay";
    r.holderName = x.subjectName; r.source = x.seeded.length === 0
      ? "Waiting for signatures" : `Signed by ${x.seeded.length} of ` +
        `${x.signers.length} before the demo day`;
    r.facts = [["Document", x.title], ["For", x.subjectName],
      ["Signers", x.signers.map((y) => `${y.name} (${y.signsAs})`)
        .join(", ")], ["Text", x.lines.join(" ")]];
    r.linked = [{ label: "E-sign record", href:
      hrefOf("people", "files", "signatures", x.id) }];
    return finish(c, r);
  }
  if (kind === "gov-letter") {
    const g = c.d.expiry.govLetters().find((y) => y.id === subject);
    if (g === undefined) return null;
    const p = g.employeeId === null ? null : person(c, g.employeeId);
    r.title = `${g.authority}: ${g.subject}`;
    r.holderId = g.employeeId; r.holderName = p?.name.en ??
      c.d.companyName.en;
    r.number = g.reference; r.numberMasked = g.reference;
    r.issuedOn = g.receivedOn; r.source = `Received from ${g.authority}`;
    r.facts = [["From", g.authority], ["Subject", g.subject],
      ["Reference", g.reference], ["Received", longDate(g.receivedOn)],
      ["Reply due", longDate(g.dueOn)], ["Summary", g.summary]];
    r.linked = [{ label: "Government letter", href:
      itemHref("gov-letter", g.id) }];
    return finish(c, r);
  }
  const pol = c.d.policies.byId(subject);
  if (pol === null) return null;
  r.title = pol.title; r.holderName = c.d.companyName.en;
  r.number = `v${pol.version}`; r.numberMasked = r.number;
  r.issuedOn = pol.reviewed; r.source = `Owner: ${pol.owner}`;
  r.facts = [["Policy", pol.title], ["Version", pol.version],
    ["Owner", pol.owner], ["Last reviewed", longDate(pol.reviewed)],
    ["Summary", pol.summary]];
  r.linked = [{ label: "Policy library", href: hrefOf("me", "policies") }];
  return finish(c, r);
}

function adHocDoc(c: DocCtx, kind: DocKind, subject: string):
  DocRecord | null {
  const { holderId, label } = splitSubject(subject);
  const p = holderId === null ? null : person(c, holderId);
  if (holderId !== null && p === null) return null;
  const r = blank(kind, subject);
  r.title = label || r.title;
  r.holderId = holderId; r.holderName = p?.name.en ?? c.d.companyName.en;
  r.issuedOn = c.d.expiry.asOf; r.source = "Attached in the app";
  r.facts = [["Document", KINDS[kind].title], ["Name", r.title],
    ["For", r.holderName], ["Date", longDate(c.d.expiry.asOf)]];
  return finish(c, r);
}

/** One document by kind and subject, or null (not in the data). */
export function resolveDoc(c: DocCtx, kind: DocKind, subject: string):
  DocRecord | null {
  if (!(kind in KINDS)) return null;
  if (FEED_KINDS.includes(kind)) return feedDoc(c, kind, subject);
  if (kind === "payslip") return payslipDoc(c, subject);
  if (KINDS[kind].person === true) return personDoc(c, kind, subject);
  if (KINDS[kind].adHoc === true) return adHocDoc(c, kind, subject);
  return paperDoc(c, kind, subject);
}

/** Every document the data names, for the finder (access is checked
 * by the caller, never here). */
export function allDocs(c: DocCtx): DocRecord[] {
  const out: DocRecord[] = [];
  const add = (x: DocRecord | null): void => { if (x !== null) out.push(x); };
  for (const r of feedOf(c.d)) add(feedDoc(c, r.kind as DocKind,
    r.id));
  for (const p of c.d.people.people()) {
    for (const k of ["contract", "certificate", "photo", "payslip"] as
      const) add(resolveDoc(c, k, p.id));
  }
  for (const l of c.d.papers.letters()) add(resolveDoc(c, "letter", l.id));
  for (const x of c.d.esign.docs()) add(resolveDoc(c, "esign", x.id));
  for (const g of c.d.expiry.govLetters()) {
    add(resolveDoc(c, "gov-letter", g.id));
  }
  for (const p of c.d.policies.library()) add(resolveDoc(c, "policy",
    p.id));
  return out;
}

export { KIND_LIST };
export type { DocLink };
