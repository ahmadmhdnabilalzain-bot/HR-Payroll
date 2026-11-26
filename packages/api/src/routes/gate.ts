import type { AppDeps } from "../deps";
import { acknowledge, gateReport } from "../gate/ack";
import {
  createContractSalary,
  listContractSalaries,
} from "../gate/contracts";
import { register, type App } from "../http/context";

export function registerGateRoutes(app: App, deps: AppDeps): void {
  register(app, deps, "getPayRunGate", gateReport);
  register(app, deps, "acknowledgeGateFinding", acknowledge);
  register(app, deps, "listContractSalaries", listContractSalaries);
  register(app, deps, "createContractSalary", createContractSalary);
}
