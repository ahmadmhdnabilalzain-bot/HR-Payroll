import {
  FileLife,
  FileReconcileInput,
  FileResultInput,
} from "./file-life";
import { IdParams } from "./primitives";
import { PAYROLL, ten, type RouteDef } from "./route-def";

/**
 * The pay file's life (spec 10.1). Owner and HR read it and take each
 * step; the handler checks the people rules (the issuer did not check
 * or sign off the run, the closer did not issue the file). A step is
 * taken once: the table's key refuses a second, and nothing is taken
 * back.
 */
export const FILE_LIFE_ROUTES: readonly RouteDef[] = [
  ten(PAYROLL, { id: "getFileLife", method: "GET",
    path: "/v1/pay-runs/{id}/file-life", params: IdParams,
    response: FileLife }),
  ten(PAYROLL, { id: "issueFile", method: "POST",
    path: "/v1/pay-runs/{id}/file-life/issue", params: IdParams,
    response: FileLife, status: 201 }),
  ten(PAYROLL, { id: "recordFileResult", method: "POST",
    path: "/v1/pay-runs/{id}/file-life/result", params: IdParams,
    body: FileResultInput, response: FileLife, status: 201 }),
  ten(PAYROLL, { id: "reconcileFile", method: "POST",
    path: "/v1/pay-runs/{id}/file-life/reconcile", params: IdParams,
    body: FileReconcileInput, response: FileLife, status: 201 }),
  ten(PAYROLL, { id: "closeFile", method: "POST",
    path: "/v1/pay-runs/{id}/file-life/close", params: IdParams,
    response: FileLife, status: 201 }),
];
