import type { TenantConfig } from "@payroll/tenant";

/**
 * Demo switch for the commercial modules (LEDGER 24dk): `?modules=crm`
 * turns the named modules on for this page load, so the sales desk can
 * be shown and walked without a second client pack. The default company
 * keeps them off (goldens and headline figures do not move). Only the
 * commercial modules named here can be switched this way; a real client
 * is set up with a pack (docs/ops/new-client-pack.md, task 18).
 */
export const DEMO_SWITCHABLE: readonly string[] = ["crm"];

export function withDemoModules(c: TenantConfig, search: string):
  TenantConfig {
  const asked = (new URLSearchParams(search).get("modules") ?? "")
    .split(",").map((m) => m.trim())
    .filter((m) => DEMO_SWITCHABLE.includes(m));
  if (asked.length === 0) return c;
  const modules = { ...c.modules };
  for (const m of asked) {
    modules[m] = { enabled: true, flags: {}, settings: {} };
  }
  return { ...c, modules };
}
