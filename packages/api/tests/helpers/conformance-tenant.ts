import type { Res } from "./test-app";

type Hitter = (id: string, token: string | null, company: string | null,
  params?: Record<string, string>, body?: unknown) => Promise<Res>;

/**
 * One successful call to each tenant configuration route. It runs after
 * the owner's route changes, so the version list holds route-change
 * versions beside the backfill-free first one.
 */
export async function tenantFlow(hit: Hitter, owner: string,
  employee: string, c: string): Promise<void> {
  await hit("getTenantConfig", employee, c);
  await hit("getTenantConfigFull", owner, c);
  await hit("listTenantVersions", owner, c);
  await hit("getTenantVersion", owner, c, { version: "1" });
}
