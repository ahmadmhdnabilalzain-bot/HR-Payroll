import { MAX_BODY_BYTES } from "./limits";
import { fail, ok } from "./result";
import type { Result } from "./types";

/** Reads the JSON body the Pages Function sends, within the size cap. */
export async function readJson(request: Request): Promise<Result<unknown>> {
  const type = mediaType(request.headers.get("content-type"));
  if (type !== "application/json") return fail("unsupported-media-type");
  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > MAX_BODY_BYTES) return fail("too-large");
  const bytes = await request.arrayBuffer();
  if (bytes.byteLength > MAX_BODY_BYTES) return fail("too-large");
  return parseJson(new TextDecoder().decode(bytes));
}

function parseJson(text: string): Result<unknown> {
  try {
    return ok(JSON.parse(text));
  } catch {
    return fail("invalid-message");
  }
}

function mediaType(header: string | null): string {
  const [type = ""] = (header ?? "").split(";");
  return type.trim().toLowerCase();
}
