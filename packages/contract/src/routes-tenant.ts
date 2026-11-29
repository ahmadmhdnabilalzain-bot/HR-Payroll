import {
  TenantConfigFull,
  TenantConfigView,
  TenantVersionList,
  TenantVersionParams,
  TenantVersionView,
} from "./tenant-config";
import { ALL_ROLES, OWNER, ten, type RouteDef } from "./route-def";

/**
 * The tenant's configuration, read only (tenant-configuration spec,
 * step 11). Every role may read the small view the screens need (name,
 * words, module switches, route). The owner reads the whole resolved
 * config with where each value came from, the version list and one
 * stored pack. Nothing here applies, reviews or rolls back a pack.
 */
export const TENANT_ROUTES: readonly RouteDef[] = [
  ten(ALL_ROLES, { id: "getTenantConfig", method: "GET",
    path: "/v1/tenant/config", response: TenantConfigView }),
  ten(OWNER, { id: "getTenantConfigFull", method: "GET",
    path: "/v1/tenant/config/full", response: TenantConfigFull }),
  ten(OWNER, { id: "listTenantVersions", method: "GET",
    path: "/v1/tenant/versions", response: TenantVersionList }),
  ten(OWNER, { id: "getTenantVersion", method: "GET",
    path: "/v1/tenant/versions/{version}", params: TenantVersionParams,
    response: TenantVersionView }),
];
