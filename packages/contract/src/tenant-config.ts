import { z } from "zod";
import { WpsRoute } from "./company";
import { Id, listOf, Timestamp } from "./primitives";

/**
 * What the API serves of a tenant's configuration (tenant-configuration
 * spec, step 11): read only. The sector names are plain strings here; a
 * test in the API pins them to the tenant package's lists, so the wire
 * format stays free of a client or sector word.
 */

const Words = z.record(z.string(), z.string());

/** A module's switch as stored. A module the config does not name is
 * absent; the server holds no module manifests, so it never guesses a
 * sector default. */
export const TenantModuleView = z.object({
  enabled: z.boolean(),
  flags: z.record(z.string(), z.boolean()),
});

/** The small view every signed-in role may read. */
export const TenantConfigView = z.object({
  name: z.string(),
  nameAr: z.string().nullable(),
  sector: z.string(),
  subProfile: z.string().nullable(),
  kind: z.enum(["production", "sandbox"]),
  /** The salary-file route, as set (`Company.wpsRoute` is the same). */
  wpsRoute: WpsRoute,
  /** `unset`: no profile row yet, so the route is the safe default. */
  profileState: z.enum(["set", "unset"]),
  words: Words,
  wordsAr: Words,
  modules: z.record(z.string(), TenantModuleView),
  /** The current config version, or null while none is stored. */
  version: z.number().int().positive().nullable(),
});
export type TenantConfigView = z.infer<typeof TenantConfigView>;

/** `backfill`: made by the migration; `route-change`: one setting; `pack`:
 * a configuration pack. */
export const TENANT_VERSION_SOURCES = ["backfill", "signup", "route-change",
  "pack"] as const;
export const TenantVersionSource = z.enum(TENANT_VERSION_SOURCES);

export const TenantVersionRef = z.object({
  version: z.number().int().positive(),
  digest: z.string(),
  source: TenantVersionSource,
});

/** The owner's view: the whole resolved config and where each value
 * came from (the layer that set it). */
export const TenantConfigFull = z.object({
  view: TenantConfigView,
  config: z.record(z.string(), z.unknown()),
  provenance: z.record(z.string(), z.string()),
  current: TenantVersionRef.nullable(),
  /** The id of the client pack the config was resolved with, or null. */
  clientPackId: z.string().nullable(),
});
export type TenantConfigFull = z.infer<typeof TenantConfigFull>;

export const TenantVersionRow = TenantVersionRef.extend({
  appliedBy: Id.nullable(),
  reviewedBy: Id.nullable(),
  createdAt: Timestamp,
  current: z.boolean(),
});
export const TenantVersionList = listOf(TenantVersionRow);

/** One stored version with the pack text as it was applied. */
export const TenantVersionView = TenantVersionRef.extend({
  createdAt: Timestamp,
  pack: z.record(z.string(), z.unknown()),
});

export const TenantVersionParams = z.object({
  version: z.coerce.number().int().positive(),
});
