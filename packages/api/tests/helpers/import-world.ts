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

/** Uploads, maps, validates (clean) and returns id and plan hash. */
export async function validated(ctx: Ctx, token: string, companyId: string,
  kind: string, csv: string, extra: Record<string, number> = {})
  : Promise<{ id: string; planHash: string }> {
  const b = await mapped(ctx, token, companyId, kind, csv, extra);
  const v = await imp(ctx, token, companyId, "POST", `/${b.id}/validate`);
  if (v.body.status !== "validated") {
    throw new Error(`validate ${v.status} ${v.text}`);
  }
  return { id: b.id, planHash: v.body.planHash };
}

/** Validates and commits; throws unless the commit answers 200. */
export async function committed(ctx: Ctx, token: string,
  companyId: string, kind: string, csv: string): Promise<string> {
  const v = await validated(ctx, token, companyId, kind, csv);
  const r = await imp(ctx, token, companyId, "POST", `/${v.id}/commit`,
    { planHash: v.planHash });
  if (r.status !== 200) throw new Error(`commit ${r.status} ${r.text}`);
  return v.id;
}

/** A query in the company's tenant (test reads past the API). */
export async function sql<T = Record<string, any>>(ctx: Ctx,
  companyId: string, text: string, params: unknown[] = []): Promise<T[]> {
  const { withTenant } = await import("../../src/db/tenant");
  return withTenant(ctx.deps.db, { companyId, userId: null },
    (tx) => tx.query<T>(text, params));
}
