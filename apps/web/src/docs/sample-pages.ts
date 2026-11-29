import { wrap } from "./facts";
import {
  bars, box, C, field, frame, silhouette, text, type DrawCtx,
} from "./sample";
import type { DocRecord, SamplePage } from "./types";

const fact = (r: DocRecord, key: string): string =>
  r.facts.find((f) => f[0] === key)?.[1] ?? "";

const SEX = (r: DocRecord): string =>
  fact(r, "Name").length % 2 === 0 ? "F" : "M";

/** A line of filler that is plainly not a machine-readable zone. */
const NOT_MRZ = (n: number): string =>
  ("SAMPLE<<NOT<A<REAL<LINE<<<<<<<<<<<<<<<<<<<<<<<<").slice(0, n);

function passport(c: DrawCtx): SamplePage {
  if (c.page === 1) {
    return frame(c, 640, 440, "Sample Passport Office (fictional)",
      text(32, 80, "OBSERVATIONS", { size: 11, fill: C.G4, ls: 2 }) +
      text(32, 112, "No observations on this sample page.",
        { size: 15 }) + bars(32, 150, 560, 5));
  }
  const r = c.rec;
  const body = silhouette(32, 62, 130, 165) +
    field(c, 190, 80, "Surname and given names", fact(r, "Name"), "name",
      400) +
    field(c, 190, 130, "Nationality (code)", fact(r, "Nationality"),
      undefined, 140) +
    field(c, 350, 130, "Date of birth", fact(r, "Date of birth"),
      undefined, 220) +
    field(c, 190, 180, "Passport number", c.numberText, "number", 200) +
    field(c, 410, 180, "Sex", SEX(r), undefined, 80) +
    field(c, 190, 230, "Date of issue", fact(r, "Date of issue"),
      undefined, 200) +
    field(c, 410, 230, "Date of expiry", fact(r, "Date of expiry"),
      "expiry", 200) +
    box(24, 320, 592, 84, { fill: "#ffffff", stroke: C.G3, dash: true }) +
    text(36, 352, `P<SMP${NOT_MRZ(38)}`, { size: 13, mono: true,
      fill: C.G4 }) +
    text(36, 384, NOT_MRZ(44), { size: 13, mono: true, fill: C.G4 }) +
    text(32, 300, "Not a valid machine-readable zone.", { size: 9,
      fill: C.G4 });
  return frame(c, 640, 440, "Sample Passport Office (fictional)", body);
}

function visa(c: DrawCtx): SamplePage {
  const r = c.rec;
  const body = silhouette(32, 62, 110, 140) +
    field(c, 170, 80, "Holder", fact(r, "Name"), "name", 420) +
    field(c, 170, 130, "Residence number", c.numberText, "number", 260) +
    field(c, 400, 130, "Profession", fact(r, "Job title"), undefined,
      230) +
    field(c, 170, 180, "Employer", fact(r, "Employer"), undefined, 300) +
    field(c, 170, 240, "Issued", fact(r, "Date of issue"), undefined,
      200) +
    field(c, 400, 240, "Expires", fact(r, "Date of expiry"), "expiry",
      200) +
    box(32, 300, 576, 70, { stroke: C.G3, dash: true }) +
    text(320, 340, "Sticker page, sample layout. No code printed.",
      { size: 11, fill: C.G4, anchor: "middle" });
  return frame(c, 640, 400, "Sample Residency Office (fictional)", body);
}

function card(c: DrawCtx, issuer: string, label: string): SamplePage {
  const r = c.rec;
  if (c.page === 1) {
    const back = text(24, 74, "BACK OF CARD (SAMPLE)", { size: 10,
      fill: C.G4, ls: 2 }) +
      field(c, 24, 116, `${label} number`, c.numberText, "number", 300) +
      field(c, 24, 170, "Employer", fact(r, "Employer"), undefined, 300) +
      box(24, 224, 280, 56, { fill: "#ffffff", stroke: C.G3, dash: true }) +
      text(34, 256, "Signature (sample)", { size: 11, fill: C.G4 });
    return frame(c, 540, 340, issuer, back);
  }
  // A card held by the company has no photo and no nationality.
  const own = r.holderId !== null;
  const x = own ? 148 : 24;
  const body = (own ? silhouette(24, 56, 100, 126) : "") +
    field(c, x, 74, `${label} number`, c.numberText, "number", 360) +
    field(c, x, 126, own ? "Name" : "Holder", fact(r, "Name") ||
      r.holderName, "name", 480) +
    (own ? field(c, x, 178, "Nationality (code)",
      fact(r, "Nationality"), undefined, 160) : "") +
    field(c, own ? 330 : x, 178, "Expires", fact(r, "Date of expiry"),
      "expiry", 190) +
    text(24, 280, own ? fact(r, "Job title") : fact(r, "Employer"),
      { size: 12, fill: C.G4 });
  return frame(c, 540, 340, issuer, body);
}

/** An A4 page of labelled rows, with grey bars for body text. */
function form(c: DrawCtx, issuer: string, title: string,
  rows: [string, string][], key?: Record<string, string>): SamplePage {
  const head = wrap(title, 32).slice(0, 2);
  let y = 130 + (head.length - 1) * 26;
  let out = head.map((l, i) => text(36, 84 + i * 26, l, { size: 22,
    bold: true })).join("") + text(36, 104 + (head.length - 1) * 26,
    c.rec.holderName, { size: 12, fill: C.G4 });
  for (const [label, value] of rows.slice(0, 8)) {
    const lines = wrap(value, 46);
    out += field(c, 36, y, label, lines[0] ?? "", key?.[label], 520);
    lines.slice(1, 3).forEach((l, i) => {
      out += text(36, y + 36 + i * 15, c.mask(l), { size: 14,
        bold: true });
    });
    y += 54 + Math.max(0, Math.min(lines.length, 3) - 1) * 15;
  }
  out += bars(36, y + 10, 520, 5) + box(36, 742, 220, 52,
    { fill: "#ffffff", stroke: C.G3, dash: true }) +
    text(46, 772, "Signature (sample)", { size: 11, fill: C.G4 });
  return frame(c, 595, 842, issuer, out);
}

function contract(c: DrawCtx): SamplePage {
  const r = c.rec;
  const co = fact(r, "Employer");
  if (c.page === 0) {
    return form(c, `${co} (fictional)`, "Employment contract", [
      ["Employer", co], ["Employee", fact(r, "Name")],
      ["Job title", fact(r, "Job title")],
      ["Department", fact(r, "Department")],
      ["Start date", fact(r, "Start date")],
      ["Contract number", c.numberText]]);
  }
  if (c.page === 1) {
    return form(c, `${co} (fictional)`, "Pay and terms", [
      ["Monthly pay", fact(r, "Monthly pay") || "On the payslip"],
      ["Working week", "Five days, sample wording"],
      ["Notice", "Thirty days, sample wording"]],
    { "Monthly pay": "salary" });
  }
  return form(c, `${co} (fictional)`, "Signatures", [
    ["Signed for the employer", `HR, ${co}`],
    ["Signed by the employee", fact(r, "Name")]]);
}

function payslip(c: DrawCtx): SamplePage {
  const r = c.rec;
  return form(c, `${fact(r, "Employer") || "Payroll"} (fictional)`,
    r.title, [["Name", fact(r, "Name")], ["Staff number",
      fact(r, "Staff number")], ["Gross pay", fact(r, "Gross pay")],
    ["Deductions", fact(r, "Deductions")], ["Net pay",
      fact(r, "Net pay")]], { "Gross pay": "salary",
      "Net pay": "salary" });
}

function photo(c: DrawCtx): SamplePage {
  const body = silhouette(40, 60, 280, 340) +
    text(180, 424, `${c.rec.holderName}, photo (sample)`, { size: 12,
      anchor: "middle", fill: C.G4 });
  return frame(c, 360, 460, "Staff photo (fictional)", body);
}

function certificate(c: DrawCtx): SamplePage {
  const r = c.rec;
  const body = box(24, 52, 794, 508, { stroke: C.G3, sw: 3 }) +
    text(421, 150, "CERTIFICATE (SAMPLE)", { size: 28, bold: true,
      anchor: "middle", ls: 4 }) +
    text(421, 220, "This sample page stands for a certificate awarded to",
      { size: 15, anchor: "middle", fill: C.G4 }) +
    text(421, 280, fact(r, "Name"), { size: 28, bold: true,
      anchor: "middle" }) +
    text(421, 330, fact(r, "Awarded for"), { size: 17,
      anchor: "middle" }) + bars(251, 400, 340, 3);
  return frame(c, 842, 595, "Sample Institute (fictional)", body);
}

/** Receipts, quotations, case files and the like. */
function plain(c: DrawCtx): SamplePage {
  const r = c.rec;
  return form(c, r.kind === "gov-letter" ? "Sample issuer (fictional)"
    : fact(r, "Employer") || "Fictional company", r.title,
  r.facts.filter((f) => f[1] !== ""));
}

/** One page of the sample file for this document. */
export function drawPage(c: DrawCtx): SamplePage {
  switch (c.rec.kind) {
    case "passport": return passport(c);
    case "residence-visa": return visa(c);
    case "emirates-id": return card(c, "Sample Identity Office " +
      "(fictional)", "Card");
    case "labour-card": return card(c, "Sample Labour Office " +
      "(fictional)", "Card");
    case "medical-insurance": return card(c, "Sample Insurer " +
      "(fictional)", "Member");
    case "establishment-card": return card(c, "Sample Licensing " +
      "Office (fictional)", "Card");
    case "vehicle-registration": return card(c, "Sample Licensing " +
      "Office (fictional)", "Card");
    case "vehicle-insurance": return card(c, "Sample Insurer " +
      "(fictional)", "Policy");
    case "trade-licence": return form(c, "Sample Licensing Office " +
      "(fictional)", "Trade licence", [["Legal name", c.rec.holderName],
      ["Licence number", c.numberText], ["Issued",
        fact(c.rec, "Date of issue")], ["Expires",
        fact(c.rec, "Date of expiry")], ["Activity",
        "Banking services (sample)"]], { Expires: "expiry",
      "Licence number": "number" });
    case "contract": return contract(c);
    case "payslip": return payslip(c);
    case "photo": return photo(c);
    case "certificate": return certificate(c);
    default: return plain(c);
  }
}

export function drawDoc(rec: DocRecord, o: Pick<DrawCtx, "numberText" |
  "mask" | "focus" | "copyFor">): SamplePage[] {
  return Array.from({ length: rec.pages }, (_, page) =>
    drawPage({ rec, page, ...o }));
}
