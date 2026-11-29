import { maskMoney } from "../ui/mask";
import { resolveDoc, type DocCtx } from "./catalogue";
import { mayOpen } from "./access";
import { drawDoc } from "./sample-pages";
import type { DocKind, DocRecord, OpenResult, Viewer } from "./types";

/**
 * THE SEAM. The viewer opens a document only through this port:
 * "open document by id" gives back what the viewer needs (the record's
 * metadata, a short-lived address, the mime) or a refusal.
 *
 * - Real product (`ApiDocumentPort`): `GET /v1/employee-documents/{id}/
 *   versions/{versionId}/open` (schema `DocumentOpenGrant` in
 *   packages/contract). The server checks the caller's role, writes the
 *   audit entry itself and answers with a signed address that lapses in
 *   a minute; the bytes come from the encrypted files service.
 * - Demo (`DemoDocumentPort`): the same call in the browser. The access
 *   rules run here, the audit entry is written by the demo store (the
 *   viewer dispatches it) and the "file" is a page drawn at runtime.
 *
 * DEMO ONLY: the draw, the local address, the audit through the store.
 */
export interface OpenRequest {
  kind: DocKind;
  subject: string;
  viewer: Viewer;
  /** The field to mark on the page, if the link names one. */
  focus: string | null;
  /** The number as it may be shown to this viewer now. */
  showNumber: boolean;
  /** Hide amounts (or the IT role): money prints as the mask. */
  hideAmounts: boolean;
  /** A copy for this person and day, written across every page. */
  copyFor: string | null;
}

export interface DocumentPort {
  open(req: OpenRequest): Promise<OpenResult>;
}

/** How long the demo's address lives, like the real signed one. */
export const OPEN_TTL_MS = 60_000;

const maskFor = (hide: boolean): ((t: string) => string) =>
  hide ? maskMoney : (t) => t;

export function numberFor(rec: DocRecord, show: boolean): string {
  if (rec.number === null) return "";
  return show || !rec.sensitive ? rec.number : rec.numberMasked ?? "";
}

export class DemoDocumentPort implements DocumentPort {
  constructor(private readonly ctx: () => DocCtx,
    private readonly now: () => number = Date.now) {}

  open(req: OpenRequest): Promise<OpenResult> {
    const doc = resolveDoc(this.ctx(), req.kind, req.subject);
    if (doc === null) return Promise.resolve({ ok: false,
      reason: "missing", title: "Document" });
    if (!mayOpen(req.viewer, doc)) return Promise.resolve({ ok: false,
      reason: "denied", title: doc.title });
    const pages = drawDoc(doc, { numberText: numberFor(doc,
      req.showNumber), mask: maskFor(req.hideAmounts), focus: req.focus,
    copyFor: req.copyFor });
    return Promise.resolve({ ok: true, grant: { doc, mime: "image/svg+xml",
      pages, url: `demo://${doc.id}`, expiresAt: this.now() +
        OPEN_TTL_MS } });
  }
}

/** The real adapter: one fetch of the grant route. The viewer then
 * offers the signed address (an image or a PDF) until it lapses.
 * A SKETCH: not wired to a running server (the route is not built);
 * the path takes the document id and the current version. */
export class ApiDocumentPort implements DocumentPort {
  constructor(private readonly call: (path: string) =>
    Promise<{ status: number; body: unknown }>,
  private readonly meta: (kind: DocKind, subject: string) =>
    DocRecord | null) {}

  async open(req: OpenRequest): Promise<OpenResult> {
    const doc = this.meta(req.kind, req.subject);
    const r = await this.call(`/v1/employee-documents/${req.subject}` +
      "/versions/current/open");
    if (r.status === 404) return { ok: false, reason: "missing",
      title: "Document" };
    if (r.status === 403 || doc === null) return { ok: false,
      reason: "denied", title: doc?.title ?? "Document" };
    const g = parseGrant(r.body);
    return { ok: true, grant: { doc, mime: g.mime, pages: [],
      url: g.url, expiresAt: Date.parse(g.expiresAt) } };
  }
}

/** The grant the route answers with (packages/contract
 * `DocumentOpenGrant`; tests/unit/docs-port.test.ts checks the two
 * agree). Checked by hand: only api/contract.ts imports the package. */
export interface OpenGrantWire { url: string; expiresAt: string;
  mime: string; name: string }

export function parseGrant(body: unknown): OpenGrantWire {
  const b = body as Record<string, unknown> | null;
  const str = (k: string): string => {
    const v = b?.[k];
    if (typeof v !== "string" || v === "") {
      throw new Error(`open grant: ${k} is missing`);
    }
    return v;
  };
  return { url: str("url"), expiresAt: str("expiresAt"),
    mime: str("mime"), name: str("name") };
}
