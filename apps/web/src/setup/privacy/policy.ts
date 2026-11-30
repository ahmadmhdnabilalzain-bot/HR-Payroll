import { tenantConfig } from "../../tenant/tenant";

/** The client's own policy for removal on request (tenant config,
 * `retention.removalOnRequest`); off when the client has not said. */
export function removalDefault(): boolean {
  return tenantConfig().retention.removalOnRequest ?? false;
}
