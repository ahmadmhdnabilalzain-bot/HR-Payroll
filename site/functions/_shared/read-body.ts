/** Largest JSON body accepted, in bytes. */
export const MAX_BODY_BYTES = 16 * 1024;

/** The page's script always sends JSON. Form encodings are refused: they
 * are the kinds of body another website could post without asking. */
const TYPES = ["application/json"];

export type BodyResult =
  | { ok: true; raw: Record<string, unknown> }
  | { ok: false; status: number; error: string };

/**
 * Reads a JSON body within the size cap. The declared length is
 * checked first, then the bytes actually received.
 */
export async function readBody(request: Request): Promise<BodyResult> {
  const contentType = request.headers.get("content-type") ?? "";
  if (!TYPES.includes(mediaType(contentType))) {
    return { ok: false, status: 415, error: "unsupported-media-type" };
  }
  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > MAX_BODY_BYTES) return tooLarge();
  const bytes = await request.arrayBuffer();
  if (bytes.byteLength > MAX_BODY_BYTES) return tooLarge();
  return parse(bytes);
}

function parse(bytes: ArrayBuffer): BodyResult {
  try {
    const value: unknown = JSON.parse(new TextDecoder().decode(bytes));
    return { ok: true, raw: asRecord(value) };
  } catch {
    return { ok: false, status: 400, error: "bad-request" };
  }
}

function asRecord(value: unknown): Record<string, unknown> {
  return typeof value === "object" && value !== null
    ? (value as Record<string, unknown>)
    : {};
}

function tooLarge(): BodyResult {
  return { ok: false, status: 413, error: "too-large" };
}

function mediaType(contentType: string): string {
  const [type = ""] = contentType.split(";");
  return type.trim().toLowerCase();
}
