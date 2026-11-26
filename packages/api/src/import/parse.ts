import { createHash } from "node:crypto";
import { IMPORT_LIMITS, type ImportFormat } from "@payroll/contract";
import type { ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";
import { companyKey } from "../files/files";
import { decodedLength, decodeStrict, isStrictBase64 } from
  "../receipts/base64";
import { parseCsv } from "./csv";
import { toGrid, type Grid } from "./grid";
import { sniffImport } from "./sniff";
import { readXlsx } from "./xlsx";

export interface Parsed {
  format: ImportFormat;
  sheetName: string | null;
  grid: Grid;
}

/** Strict base64 to bytes, with the size cap checked before decoding. */
export function decodeImport(text: string): Uint8Array {
  if (!isStrictBase64(text)) throw new ApiError("VALIDATION_FAILED",
    undefined, { fields: ["body.contentBase64"] });
  if (decodedLength(text) > IMPORT_LIMITS.maxBytes) {
    throw new ApiError("IMPORT_FILE_TOO_LARGE",
      "The file is larger than 5 MiB.");
  }
  const bytes = decodeStrict(text);
  if (bytes === null || bytes.length === 0) {
    throw new ApiError("IMPORT_EMPTY", "The file is empty.");
  }
  return bytes;
}

/** Sniff, read and grid one upload (pure but for zlib). */
export function parseImport(bytes: Uint8Array): Parsed {
  const format = sniffImport(bytes);
  if (format === "csv") {
    const text = new TextDecoder("utf-8").decode(bytes);
    return { format, sheetName: null, grid: toGrid(parseCsv(text)) };
  }
  const x = readXlsx(bytes);
  return { format, sheetName: x.sheetName, grid: toGrid(x.rows) };
}

export const sha256Bytes = (b: Uint8Array) =>
  createHash("sha256").update(b).digest("hex");

export const importAad = (companyId: string, id: string) =>
  `${companyId}:import_batches:file:${id}`;

export const importBlobKey = (companyId: string, id: string) =>
  `${companyId}/imports/${id}`;

/** Encrypts and stores the file; removed again if the request fails. */
export async function storeImportFile(ctx: ReqCtx, id: string,
  bytes: Uint8Array): Promise<string> {
  const c = ctx.tenant!.companyId;
  const key = importBlobKey(c, id);
  const sealed = (await companyKey(ctx)).encryptBytes(importAad(c, id),
    bytes);
  ctx.onFailure(() => ctx.deps.blobs.delete(key));
  await ctx.deps.blobs.put(key, sealed);
  return key;
}

/**
 * Re-reads the stored file, decrypts it, checks its SHA-256 and parses
 * it again (the grid is never stored, Ruling 5).
 */
export async function loadParsed(ctx: ReqCtx,
  b: { id: string; blob_key: string; sha256: string })
  : Promise<Parsed> {
  const c = ctx.tenant!.companyId;
  const sealed = await ctx.deps.blobs.get(b.blob_key);
  if (sealed === null) throw new ApiError("NOT_FOUND");
  const key = await companyKey(ctx);
  const bytes = key.decryptBytes(importAad(c, b.id), sealed);
  if (sha256Bytes(bytes) !== b.sha256) {
    throw new ApiError("IMPORT_PARSE_FAILED",
      "The stored file does not match its checksum.", { line: "0" });
  }
  return parseImport(bytes);
}
