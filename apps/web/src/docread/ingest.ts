import { sha256 } from "../api/mock/sha256";
import type { Who } from "./access";
import type { Reading } from "./docread-state";
import { isZip, readZip, type ZipSkip } from "./zip";
import type { DocumentReader, Target } from "./types";

/**
 * Files in, readings out. A zip bundle is opened and each file inside
 * is read on its own; one list comes back. Bytes live only for the
 * length of this call: a reading keeps the hash, name, size and what
 * was read, never the file.
 */
export interface Incoming { name: string; mime: string; bytes: Uint8Array }

export interface IngestCtx {
  by: string;
  role: Who;
  on: string;
  target: Target;
  subject: string | null;
  newId: () => string;
}

export interface Ingested { readings: Reading[]; skipped: ZipSkip[];
  bundleId: string | null }

export async function hashOf(bytes: Uint8Array): Promise<string> {
  const subtle = globalThis.crypto?.subtle;
  if (subtle !== undefined) {
    try {
      const d = await subtle.digest("SHA-256", bytes as unknown as
        BufferSource);
      return [...new Uint8Array(d)].map((b) => b.toString(16)
        .padStart(2, "0")).join("");
    } catch { /* fall through */ }
  }
  return sha256(new TextDecoder("latin1").decode(bytes));
}

const MIME: Record<string, string> = { pdf: "application/pdf",
  png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg",
  webp: "image/webp", zip: "application/zip" };
const mimeOf = (n: string, m: string): string => m !== "" ? m :
  MIME[n.split(".").pop()?.toLowerCase() ?? ""] ?? "application/octet-stream";

export async function ingest(items: readonly Incoming[],
  reader: DocumentReader, ctx: IngestCtx): Promise<Ingested> {
  const skipped: ZipSkip[] = [];
  const flat: Incoming[] = [];
  let bundleId: string | null = null;
  for (const it of items) {
    if (isZip(it.bytes) || /\.zip$/i.test(it.name)) {
      const z = await readZip(it.bytes);
      bundleId = bundleId ?? `${ctx.newId()}-bundle`;
      if (!z.ok) { skipped.push({ name: it.name, why: z.message }); continue; }
      skipped.push(...z.skipped);
      for (const f of z.files) flat.push({ name: f.name, mime: "",
        bytes: f.bytes });
    } else flat.push(it);
  }
  const readings: Reading[] = [];
  for (const f of flat.slice(0, 40)) {
    const result = await reader.read({ bytes: f.bytes,
      mime: mimeOf(f.name, f.mime), name: f.name });
    readings.push({ id: ctx.newId(), bundleId, fileName: f.name.split("/")
      .pop() ?? f.name, mime: mimeOf(f.name, f.mime), size: f.bytes.length,
    hash: await hashOf(f.bytes), on: ctx.on, by: ctx.by, role: ctx.role,
    target: ctx.target, subject: ctx.subject, result, edits: {},
    status: "review", reason: "", draftId: null });
  }
  // A skipped or refused file is not lost: it is a reading that says so.
  for (const k of skipped) {
    const id = ctx.newId();
    readings.push({ id, bundleId, fileName: k.name.split("/").pop() ??
      k.name, mime: "", size: 0, hash: `skipped-${id}`, on: ctx.on,
    by: ctx.by, role: ctx.role, target: ctx.target, subject: ctx.subject,
    result: { ok: false, reason: "unsupported", message:
      `${k.why}. I could not read this file: enter the details.` },
    edits: {}, status: "review", reason: "", draftId: null });
  }
  return { readings, skipped, bundleId };
}
