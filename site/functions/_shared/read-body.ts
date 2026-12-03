/** Largest form or JSON body accepted, in bytes. */
export const MAX_BODY_BYTES = 16 * 1024;

const TYPES = [
  "application/json",
  "application/x-www-form-urlencoded",
  "multipart/form-data",
];

export type BodyResult =
  | { ok: true; raw: Record<string, unknown> }
  | { ok: false; status: number; error: string };

/**
 * Reads a JSON or form body within the size cap. The declared length is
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
  return parse(bytes, contentType);
}

async function parse(
  bytes: ArrayBuffer,
  contentType: string,
): Promise<BodyResult> {
  const headers = { "content-type": contentType };
  const copy = new Response(bytes, { headers });
  try {
    if (mediaType(contentType) === "application/json") {
      return { ok: true, raw: asRecord(await copy.json()) };
    }
    const form = await copy.formData();
    return { ok: true, raw: Object.fromEntries(form.entries()) };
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
