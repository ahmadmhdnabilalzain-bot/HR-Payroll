import { enabled } from "@payroll/tenant";
import { registry } from "../kernel/registry";
import { tenantConfig } from "../tenant/tenant";

/**
 * The one question about a desk idea: is it on for this tenant? It
 * reads the tenant configuration (`modules[id].enabled`, else the
 * module's own `sectors` default) through `@payroll/tenant`, so there
 * is no fifth flag store. The tenant does not change while the page is
 * open (tenant/tenant.ts), so the navigation may read it once when the
 * registry builds its area list. A module is on only when every module
 * it `requires` is on too.
 *
 * Disabling is a hide, never a delete (spec 2.4): the log keeps what
 * people did, and it returns when the module is switched on again.
 */
export function deskOn(id: string): boolean {
  const mods = registry().modules;
  const own = mods.find((m) => m.id === id);
  if (own === undefined) return false;
  if (!enabled(tenantConfig(), id, mods)) return false;
  return (own.requires ?? []).every((r) => deskOn(r));
}

/** Why a route answers "not on for your company", in plain words. */
export function offWords(id: string): string {
  const m = tenantConfig().modules[id];
  if (m?.enabled === false) {
    return "It was switched off in this company's configuration.";
  }
  return "It is not part of this company's setup. HR can ask for it to " +
    "be added to the configuration.";
}
