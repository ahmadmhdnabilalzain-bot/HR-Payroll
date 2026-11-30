import { layersOf, PACKS, resolveLayers, type Json } from "@payroll/tenant";
import { setTenantConfig } from "../../src/tenant/tenant";

/** The demo tenant plus a client layer that sets the session module
 * (and, when given, the tenant's own session limits). It is a real
 * (production) tenant: a demo tenant has the reminder held off. */
export function withSession(sw: { enabled: boolean;
  settings: Record<string, Json> } | null,
security: Record<string, Json> = {}): void {
  const below = layersOf(PACKS["zarqan"]!);
  if (typeof below === "string") throw new Error(below);
  const r = resolveLayers([...below, { name: "client", id: "t",
    version: "1", config: { ...(sw === null ? {} : { modules: { session: {
      enabled: sw.enabled, flags: {}, settings: sw.settings } } }),
    security, kind: "production" } }]);
  if (!r.ok) throw new Error(JSON.stringify(r.problems));
  setTenantConfig(r.config);
}
