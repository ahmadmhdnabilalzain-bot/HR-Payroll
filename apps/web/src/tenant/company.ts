import {
  buildDemoCompany,
  DEFAULT_SEED,
  type DemoCompany,
} from "@payroll/demo-data";
import { wpsShown } from "./tenant";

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
