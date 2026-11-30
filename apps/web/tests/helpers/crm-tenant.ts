import { layersOf, PACKS, resolveLayers } from "@payroll/tenant";
import { setTenantConfig } from "../../src/tenant/tenant";

/**
 * The demo tenant with the commercial module `crm` switched on (or off
 * again with false). The sample company keeps it off by default, so
 * every CRM test that renders a page or asks the registry calls this
 * first and `crmTenant(null)` in afterEach to restore the default.
 */
export function crmTenant(on: boolean | null): void {
  if (on === null) { setTenantConfig(null); return; }
  const below = layersOf(PACKS["zarqan"]!);
  if (typeof below === "string") throw new Error(below);
  const r = resolveLayers([...below, { name: "client", id: "t",
    version: "1", config: { modules: { crm: { enabled: on, flags: {},
      settings: {} } } } }]);
  if (!r.ok) throw new Error(JSON.stringify(r.problems));
  setTenantConfig(r.config);
}
