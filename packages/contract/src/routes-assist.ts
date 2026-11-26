import {
  ImportBatch,
  ImportBatchList,
  ImportUpload,
  MappingUpdate,
} from "./imports";
import {
  CommitRequest,
  ImportDryRun,
  ImportFindingsCsv,
  ImportReport,
  RollbackRequest,
} from "./import-findings";
import { IdParams } from "./primitives";
import { INTRANET_ROUTES } from "./routes-intranet";
import { CHAT_ROUTES } from "./routes-chat";
import { OWNER, PAYROLL, ten, type RouteDef } from "./route-def";
import {
  ParallelRun,
  ParallelRunCreate,
  ParallelRunCsv,
  ParallelRunList,
} from "./parallel-run";

/** The import upload body: a 5 MiB file as base64 JSON (Ruling 3). */
export const IMPORT_BODY_LIMIT = 7340032;

const IMPORT_ROUTES: readonly RouteDef[] = [
  ten(PAYROLL, { id: "createImport", method: "POST", path: "/v1/imports",
    body: ImportUpload, response: ImportBatch, status: 201,
    bodyLimit: IMPORT_BODY_LIMIT }),
  ten(PAYROLL, { id: "listImports", method: "GET", path: "/v1/imports",
    response: ImportBatchList }),
  ten(PAYROLL, { id: "getImport", method: "GET",
    path: "/v1/imports/{id}", params: IdParams, response: ImportBatch }),
  ten(PAYROLL, { id: "putImportMapping", method: "PUT",
    path: "/v1/imports/{id}/mapping", params: IdParams,
    body: MappingUpdate, response: ImportBatch }),
  ten(PAYROLL, { id: "validateImport", method: "POST",
    path: "/v1/imports/{id}/validate", params: IdParams,
    response: ImportDryRun }),
  ten(PAYROLL, { id: "downloadImportFindings", method: "GET",
    path: "/v1/imports/{id}/findings", params: IdParams,
    response: ImportFindingsCsv, contentType: "text/plain" }),
  ten(PAYROLL, { id: "commitImport", method: "POST",
    path: "/v1/imports/{id}/commit", params: IdParams, body: CommitRequest,
    response: ImportBatch }),
  ten(OWNER, { id: "rollbackImport", method: "POST",
    path: "/v1/imports/{id}/rollback", params: IdParams,
    body: RollbackRequest, response: ImportBatch, mfa: true }),
  ten(PAYROLL, { id: "discardImport", method: "POST",
    path: "/v1/imports/{id}/discard", params: IdParams,
    response: ImportBatch }),
  ten(PAYROLL, { id: "getImportReport", method: "GET",
    path: "/v1/imports/{id}/report", params: IdParams,
    response: ImportReport }),
];

/**
 * Plan 17's routes: import and parallel run, intranet, chat and the
 * assistant (each task appends its own).
 */
const PARALLEL_ROUTES: readonly RouteDef[] = [
  ten(PAYROLL, { id: "createParallelRun", method: "POST",
    path: "/v1/parallel-runs", body: ParallelRunCreate,
    response: ParallelRun, status: 201 }),
  ten(PAYROLL, { id: "listParallelRuns", method: "GET",
    path: "/v1/parallel-runs", response: ParallelRunList }),
  ten(PAYROLL, { id: "getParallelRun", method: "GET",
    path: "/v1/parallel-runs/{id}", params: IdParams,
    response: ParallelRun }),
  ten(PAYROLL, { id: "downloadParallelRun", method: "GET",
    path: "/v1/parallel-runs/{id}/report", params: IdParams,
    response: ParallelRunCsv, contentType: "text/plain" }),
];

export const ASSIST_ROUTES: readonly RouteDef[] = [
  ...IMPORT_ROUTES,
  ...PARALLEL_ROUTES,
  ...INTRANET_ROUTES,
  ...CHAT_ROUTES,
];
