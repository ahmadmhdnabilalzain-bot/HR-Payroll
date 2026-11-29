import { z } from "zod";
import { AllowedMime } from "./files";
import { Id, Timestamp } from "./primitives";

/**
 * Open a document (the viewer's one call). The server checks the
 * caller's role against the document, writes the audit entry
 * ("<person> opened passport of <person>") and answers with a signed
 * address that lapses within OPEN_URL_TTL_SECONDS; the bytes then come
 * from the encrypted files service. The viewer never gets a permanent
 * address.
 *
 * The route this schema is for: `GET /v1/employee-documents/{id}/
 * versions/{versionId}/open` (and the same under `/v1/library/{id}`
 * and `/v1/letters/{id}`). It is NOT registered in ROUTES yet: a route
 * needs its handler and audit hook in packages/api in the same change,
 * and the route list is fixed until that is built. The browser demo
 * implements the same shape (apps/web/src/docs/port.ts).
 */
export const OPEN_URL_TTL_SECONDS = 60;

export const DocumentOpenGrant = z.object({
  documentId: Id,
  versionId: Id,
  /** A signed address; valid until `expiresAt`, then refused. */
  url: z.string().min(1).max(2000),
  expiresAt: Timestamp,
  mime: AllowedMime,
  name: z.string().min(1).max(200),
  size: z.number().int().min(1),
  sha256: z.string().regex(/^[0-9a-f]{64}$/),
  /** What the caller may do with it, decided by their role. */
  allow: z.object({
    download: z.boolean(),
    /** The original file; false means a watermarked copy only. */
    original: z.boolean(),
    showNumber: z.boolean(),
    replace: z.boolean(),
  }),
});
export type DocumentOpenGrant = z.infer<typeof DocumentOpenGrant>;
