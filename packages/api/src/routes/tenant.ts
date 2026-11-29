import type {
  TenantConfigFull,
  TenantConfigView,
} from "@payroll/contract";
import { publicView, versionSource, type Served } from "@payroll/tenant";
import type { AppDeps } from "../deps";
import { register, type App, type ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";
import { loadVersions, readServed } from "../tenant/read";

/**
 * The tenant's configuration, read only (spec step 11). Every role
 * reads the small view; the owner reads the whole resolved config, the
 * version list and one stored pack. A stored version of a shape this
 * build does not know is an error, not a guess.
 */

const viewOf = (s: Served): TenantConfigView => ({
  ...publicView(s.config),
  profileState: s.profileSet ? "set" : "unset",
  version: s.current?.version ?? null,
});

async function getView(ctx: ReqCtx): Promise<TenantConfigView> {
  return viewOf(await readServed(ctx.tx, ctx.tenant!.companyId));
}

async function getFull(ctx: ReqCtx): Promise<TenantConfigFull> {
  const s = await readServed(ctx.tx, ctx.tenant!.companyId);
  return { view: viewOf(s), config: { ...s.config },
    provenance: { ...s.provenance }, current: s.current,
    clientPackId: s.clientPackId };
}

function sourceOf(v: { version: number; digest: string; pack: unknown }) {
  const source = versionSource(v);
  if (source === null) {
    throw new Error(`config version ${v.version} has an unknown shape`);
  }
  return source;
}

async function listVersions(ctx: ReqCtx) {
  const companyId = ctx.tenant!.companyId;
  const s = await readServed(ctx.tx, companyId);
  const rows = await loadVersions(ctx.tx, companyId);
  return { items: rows.map((v) => ({ version: v.version,
    digest: v.digest, source: sourceOf(v), appliedBy: v.applied_by,
    reviewedBy: v.reviewed_by, createdAt: v.created_at,
    current: v.version === s.current?.version })) };
}

async function getVersion(ctx: ReqCtx<unknown, unknown,
  { version: number }>) {
  const rows = await loadVersions(ctx.tx, ctx.tenant!.companyId);
  const v = rows.find((x) => x.version === ctx.params.version);
  if (v === undefined) throw new ApiError("NOT_FOUND");
  return { version: v.version, digest: v.digest, source: sourceOf(v),
    createdAt: v.created_at, pack: v.pack as Record<string, unknown> };
}

export function registerTenantRoutes(app: App, deps: AppDeps): void {
  register(app, deps, "getTenantConfig", getView);
  register(app, deps, "getTenantConfigFull", getFull);
  register(app, deps, "listTenantVersions", listVersions);
  register(app, deps, "getTenantVersion", getVersion);
}
