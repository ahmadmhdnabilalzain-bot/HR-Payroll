import type { MemoryBlobStore } from "../../src/storage/blob";
import { memoryBlobStore } from "../../src/storage/blob";
import { seedCompany, type Seeded } from "./seed";
import { call, makeApp, type Res } from "./test-app";

export type Ctx = Awaited<ReturnType<typeof makeApp>>;

export const b64 = (s: string | Uint8Array) =>
  Buffer.from(typeof s === "string" ? new TextEncoder().encode(s) : s)
    .toString("base64");

/** A seeded company and the memory blob store the app writes to. */
export async function importWorld(name: string, start?: string)
  : Promise<{ ctx: Ctx; s: Seeded; blobs: MemoryBlobStore }> {
  const blobs = memoryBlobStore();
  const ctx = await makeApp(start === undefined ? { blobs }
    : { blobs, start });
  return { ctx, s: await seedCompany(ctx, name), blobs };
}

export function upload(ctx: Ctx, token: string, companyId: string,
  kind: string, csv: string | Uint8Array, fileName = "file.csv")
  : Promise<Res> {
  return call(ctx.app, token, companyId, "POST", "/v1/imports",
    { kind, fileName, contentBase64: b64(csv) });
}

export function imp(ctx: Ctx, token: string, companyId: string,
  method: string, path: string, body?: unknown): Promise<Res> {
  return call(ctx.app, token, companyId, method, `/v1/imports${path}`,
    body);
}

/** Uploads, maps as suggested (plus `extra`), and returns the batch. */
export async function mapped(ctx: Ctx, token: string, companyId: string,
  kind: string, csv: string, extra: Record<string, number> = {})
  : Promise<Record<string, any>> {
  const u = await upload(ctx, token, companyId, kind, csv);
  if (u.status !== 201) throw new Error(`upload ${u.status} ${u.text}`);
  const m = await imp(ctx, token, companyId, "PUT", `/${u.body.id}/mapping`,
    { mapping: { ...u.body.suggested, ...extra } });
  if (m.status !== 200) throw new Error(`map ${m.status} ${m.text}`);
  return m.body;
}
