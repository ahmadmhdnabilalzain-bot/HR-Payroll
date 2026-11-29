import { extractFields } from "./fields";
import { checkMoney } from "./checks";
import { MONEY_TEXT } from "./money";
import { readPdf } from "./pdf-read";
import type { Inflate } from "./inflate";
import {
  CANNOT_READ,
  DEMO_STATEMENT,
  type DocumentReader,
  type PageText,
  type ReadField,
  type ReadRequest,
  type ReadResult,
} from "./types";

/**
 * The adapters of the DocumentReader port.
 *
 * DemoDocumentReader is the only reader in the browser build. It parses
 * the text a PDF holds and says plainly what it could not read. It never
 * looks at a file name, and a sample goes through the same bytes path as
 * any other file.
 */
const IMAGE = /^image\//;

export class DemoDocumentReader implements DocumentReader {
  readonly id = "demo-text-layer";
  readonly kind = "demo" as const;
  readonly statement = DEMO_STATEMENT;
  constructor(private readonly inflateWith?: Inflate) {}

  async read(req: ReadRequest): Promise<ReadResult> {
    if (req.bytes.length === 0) return refuse("empty", "The file is empty.");
    const isImage = IMAGE.test(req.mime) || looksLikeImage(req.bytes);
    if (isImage) return refuse("image", "This is a picture. The demo " +
      "reader does not read pictures or scans.");
    let pdf;
    try {
      pdf = await readPdf(req.bytes, this.inflateWith);
    } catch {
      return refuse("unsupported", "The file could not be opened.");
    }
    if (!pdf.ok) return { ok: false, reason: pdf.reason,
      message: pdf.message };
    const ex = extractFields(pdf.pages);
    const pages: PageText[] = pdf.pages.map((p) => ({ width: p.width,
      height: p.height, runs: p.runs.map((r) => ({ x: r.x, y: r.y,
        w: r.text.length * r.size * 0.5, size: r.size, text: r.text,
        money: MONEY_TEXT.test(r.text.trim()) })) }));
    return { ok: true, docClass: ex.docClass, classBasis: ex.classBasis,
      language: ex.language, pages, fields: reconcile(ex.fields),
      lines: ex.lines, notes: [
        ...pdf.notes,
        ...(ex.language === "ar" ? ["Arabic text is not read by the " +
          "demo reader."] : []),
        ...(ex.docClass === "unknown" ? ["I could not tell what kind of " +
          "document this is."] : []),
        ...(ex.fields.length === 0 ? ["No fields were found."] : [])] };
  }
}

const refuse = (reason: Extract<ReadResult, { ok: false }>["reason"],
  why: string): ReadResult => ({ ok: false, reason,
  message: `${why} ${CANNOT_READ}` });

function looksLikeImage(b: Uint8Array): boolean {
  const png = b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e;
  const jpg = b[0] === 0xff && b[1] === 0xd8;
  const gif = b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46;
  const webp = b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42;
  return png || jpg || gif || webp;
}

/** Where the paper's own arithmetic disagrees, the figures involved are
 * "unsure": the text was read exactly, but one of the figures is wrong. */
function reconcile(fields: ReadField[]): ReadField[] {
  const get = (k: string): string | undefined =>
    fields.find((f) => f.key === k)?.value;
  const c = checkMoney({ lines: [], subtotal: get("subtotal") ?? "",
    vat: get("vat") ?? "", total: get("total") ?? "" });
  const bad = new Set<string>();
  if (c.sumMismatch) { bad.add("subtotal"); bad.add("vat"); bad.add("total"); }
  return fields.map((f) => bad.has(f.key) && f.confidence !== "unsure"
    ? { ...f, confidence: "unsure", basis: `${f.basis}; the figures on ` +
      "the page do not add up" } : f);
}

/**
 * SKETCH, not wired: a service reader would post the bytes to a
 * configured endpoint and schema-check what comes back. No vendor is
 * chosen or named. `readerFor` returns it only when the tenant is real,
 * its data-protection gate says on, a contract note and a retention
 * period are set, and the class is not excluded. Real tenants default
 * off; the demo reader never receives a client's real documents.
 */
export interface ReaderGate {
  /** A demo tenant uses the demo reader, whatever else is set. */
  tenantIsDemo: boolean;
  /** The company's data-protection switch (default off). */
  serviceOn: boolean;
  contractNoteId: string | null;
  retentionDays: number | null;
  /** Classes the company allows to leave its systems. */
  allowIdentityDocuments: boolean;
}

export const GATE_OFF: ReaderGate = { tenantIsDemo: true, serviceOn: false,
  contractNoteId: null, retentionDays: null,
  allowIdentityDocuments: false };

export interface Refused { ok: false; why: string }

export function serviceAllowed(g: ReaderGate, docClass: string | null)
  : true | string {
  if (g.tenantIsDemo) return "A demo company never sends a document out.";
  if (!g.serviceOn) return "Reading by a service is off for this company.";
  if (g.contractNoteId === null || g.contractNoteId === "") {
    return "No contract note is recorded for the reading service.";
  }
  if (g.retentionDays === null || g.retentionDays <= 0) {
    return "A retention period is required before reading is switched on.";
  }
  if (docClass === "identity-document" && !g.allowIdentityDocuments) {
    return "Identity documents are not sent out by default.";
  }
  return true;
}

export class ServiceDocumentReader implements DocumentReader {
  readonly id = "service-sketch";
  readonly kind = "service" as const;
  readonly statement = "A document-AI service reads this file. It may be " +
    "wrong; check every marked field.";
  constructor(private readonly endpoint: string,
    private readonly post: (url: string, bytes: Uint8Array, mime: string)
      => Promise<unknown>) {}

  async read(req: ReadRequest): Promise<ReadResult> {
    let body: unknown;
    try {
      body = await this.post(this.endpoint, req.bytes, req.mime);
    } catch {
      return refuse("unsupported", "The reading service did not answer.");
    }
    return parseReadResult(body);
  }
}

/** The reader a company may use right now. Never the service for a
 * demo or switched-off company. */
export function readerFor(g: ReaderGate, service: DocumentReader | null,
  demo: DocumentReader): DocumentReader {
  return service !== null && serviceAllowed(g, null) === true ? service
    : demo;
}

/** A reader's output is untrusted: checked by hand before it is used. */
export function parseReadResult(x: unknown): ReadResult {
  const bad = refuse("unsupported", "The reader's answer was not valid.");
  if (typeof x !== "object" || x === null) return bad;
  const r = x as Record<string, unknown>;
  if (r["ok"] === false) {
    return typeof r["message"] === "string" ? { ok: false,
      reason: "unsupported", message: r["message"].slice(0, 300) } : bad;
  }
  if (r["ok"] !== true || !Array.isArray(r["fields"]) ||
    !Array.isArray(r["pages"]) || typeof r["docClass"] !== "string") {
    return bad;
  }
  const classes = ["invoice", "quotation", "receipt", "fine-notice",
    "identity-document", "unknown"];
  if (!classes.includes(r["docClass"])) return bad;
  const marks = ["sure", "check", "unsure"];
  const fields: ReadField[] = [];
  for (const f of r["fields"] as unknown[]) {
    const o = f as Record<string, unknown> | null;
    if (o === null || typeof o !== "object" || typeof o["key"] !== "string" ||
      typeof o["value"] !== "string" || !marks.includes(String(
        o["confidence"]))) return bad;
    fields.push({ key: o["key"] as ReadField["key"],
      value: o["value"].slice(0, 500),
      confidence: o["confidence"] as ReadField["confidence"],
      basis: typeof o["basis"] === "string" ? o["basis"].slice(0, 200) : "",
      source: "ocr", region: null });
  }
  return { ok: true, docClass: r["docClass"] as never,
    classBasis: "named by the reading service",
    language: "en", pages: [], fields, lines: [], notes: [] };
}
