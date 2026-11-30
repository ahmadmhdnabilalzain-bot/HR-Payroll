import {
  DEFAULT_TENANT,
  PACKS,
  resolvePack,
  type TenantConfig,
  type Words,
  type WpsState,
} from "@payroll/tenant";
import { withDemoModules } from "./demoModules";
import { activateFor } from "./workforce";

/**
 * The tenant of this browser session (tenant-configuration spec 4.4).
 * No database: the config is resolved once from the bundled pack, named
 * by `?tenant=` (the demo bundles one). Screens never
 * hold a client's name or sector word as a literal; they read it here:
 * `words()` for the tenant words and `wps()` for the salary-file route
 * (module flags, `enabled(moduleId)`, are spec step 7, not built yet).
 * Not reactive on purpose: the tenant does not change while the page is
 * open.
 */
let current: TenantConfig | null = null;

/** The tenant id the address asks for; the default when unknown. */
export function tenantIdOf(search: string): string {
  const id = new URLSearchParams(search).get("tenant");
  return id !== null && Object.hasOwn(PACKS, id) ? id : DEFAULT_TENANT;
}

function resolveFromUrl(): TenantConfig {
  const search = typeof location === "undefined" ? "" : location.search;
  const pack = PACKS[tenantIdOf(search)] ?? PACKS[DEFAULT_TENANT];
  if (pack === undefined) throw new Error("no default tenant pack");
  const r = resolvePack(pack);
  if (!r.ok) throw new Error("tenant pack: " + JSON.stringify(r.problems));
  return withDemoModules(r.config, search);
}

export function tenantConfig(): TenantConfig {
  if (current === null) {
    current = resolveFromUrl();
    activateFor(current);
  }
  return current;
}

/**
 * Tests (and a future tenant switch) set the tenant; null resets it.
 * The demo data's workforce follows the tenant (workforce.ts), and
 * resetting restores the default.
 */
export function setTenantConfig(c: TenantConfig | null): void {
  current = c;
  activateFor(c);
}

export const words = (): Words => tenantConfig().words;
export const wordsAr = (): Words => tenantConfig().wordsAr;

/** `required`, `excluded` or `unconfirmed` (spec 2.5). */
export const wps = (): WpsState => tenantConfig().payroll.wps;

/** True only when the route is confirmed (`required`). */
export const wpsRequired = (): boolean => wps() === "required";

/** True unless the route is `excluded`. An `unconfirmed` tenant keeps
 * the WPS file, its format label and its dates, beside a plain note
 * that the route is not confirmed (register SP01): the product never
 * says which value is lawful, and a client switches to `excluded` only
 * with evidence. */
export const wpsShown = (): boolean => wps() !== "excluded";

/** Words for `t()` and for code: the tenant's, as `{name}` variables,
 * in the language of the text they fill. */
export function wordVars(lang: "en" | "ar" = "en"):
  Readonly<Record<string, string>> {
  return lang === "ar" ? wordsAr() : words();
}
