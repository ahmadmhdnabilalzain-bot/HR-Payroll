import type { AppDeps } from "../deps";
import { register, type App } from "../http/context";
import {
  catalogue,
  getAssessment,
  putAssessment,
} from "../tax/employee-expense";

/** Plan 12 Task 8: Decision 17 conditions on purchase documents. */
export function registerVatEmployeeExpenseRoutes(app: App, deps: AppDeps)
  : void {
  register(app, deps, "listEmployeeExpenseCases", async () => catalogue());
  register(app, deps, "getEmployeeExpenseAssessment", getAssessment);
  register(app, deps, "putEmployeeExpenseAssessment", putAssessment);
}
