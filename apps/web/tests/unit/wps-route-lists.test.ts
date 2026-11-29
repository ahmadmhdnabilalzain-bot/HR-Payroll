import { WPS_ROUTES as CONTRACT_ROUTES } from "@payroll/contract";
import { WPS_ROUTES as ENGINE_ROUTES } from "@payroll/engine";
import { WPS_STATES } from "@payroll/tenant";
import { describe, expect, it } from "vitest";

/**
 * The salary-file route has three names in three packages that do not
 * import each other (tenant config, contract, engine). One list drifting
 * would make the API read a value the configuration cannot write.
 */
describe("the salary-file route names", () => {
  it("are the same list in the tenant, the contract and the engine", () => {
    expect([...CONTRACT_ROUTES]).toEqual([...WPS_STATES]);
    expect([...ENGINE_ROUTES]).toEqual([...WPS_STATES]);
  });
});
