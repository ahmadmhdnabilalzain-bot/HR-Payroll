import type { AppDeps } from "../deps";
import { register, type App } from "../http/context";
import { listPeriods } from "../tax/periods";
import {
  exportDocuments,
  exportReturn,
  returnChecklist,
} from "../tax/return-files";
import {
  computeReturn,
  getReturn,
  markFiled,
  putInputs,
} from "../tax/returns";

/** Plan 12 Task 9: periods, returns, exports and the checklist. */
export function registerVatReturnRoutes(app: App, deps: AppDeps): void {
  register(app, deps, "listVatPeriods", listPeriods);
  register(app, deps, "computeVatReturn", computeReturn);
  register(app, deps, "getVatReturn", getReturn);
  register(app, deps, "putVatReturnInputs", putInputs);
  register(app, deps, "getVatReturnChecklist", returnChecklist);
  register(app, deps, "markVatReturnFiled", markFiled);
  register(app, deps, "exportVatReturn", exportReturn);
  register(app, deps, "exportVatReturnDocuments", exportDocuments);
}
