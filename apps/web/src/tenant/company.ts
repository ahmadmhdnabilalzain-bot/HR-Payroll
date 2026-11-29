import {
  buildDemoCompany,
  DEFAULT_SEED,
  type DemoCompany,
} from "@payroll/demo-data";
import type { TenantConfig } from "@payroll/tenant";
import { tenantConfig, wpsShown } from "./tenant";

/**
 * The demo company for this tenant. The salary-file route comes from the
 * tenant (`payroll.wps`): `required` and `unconfirmed` build the
 * WPS file and its statement vocabulary (register SP01: an insurer is
 * treated as in scope until evidence says otherwise); `excluded` builds
 * a salary payment file in a sample layout with none of that wording
 * (spec 2.5). Every screen that
 * needs the company builds it here, so the route never differs between
 * two screens.
 */
export function demoCompany(seed: number = DEFAULT_SEED): DemoCompany {
  return buildDemoCompany(seed, {
    salaryRoute: wpsShown() ? "wps" : "plain",
  });
}

const byTenant = new WeakMap<TenantConfig, DemoCompany>();

/**
 * The demo company with the default salary-file route, for the files
 * that read the company directly (the intelligence modules). It is
 * built after the tenant is resolved, so it holds the tenant's own
 * workforce, and kept per tenant, so a tenant switch (tests) never
 * serves the old one.
 */
export function tenantCompany(): DemoCompany {
  const t = tenantConfig();
  let c = byTenant.get(t);
  if (c === undefined) {
    c = buildDemoCompany();
    byTenant.set(t, c);
  }
  return c;
}
