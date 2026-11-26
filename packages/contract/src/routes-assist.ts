import {
  ImportBatch,
  ImportBatchList,
  ImportUpload,
  MappingUpdate,
} from "./imports";
import { ImportDryRun, ImportFindingsCsv } from "./import-findings";
import { IdParams } from "./primitives";
import { PAYROLL, ten, type RouteDef } from "./route-def";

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
];

/**
 * Plan 17's routes: import and parallel run, intranet, chat and the
 * assistant (each task appends its own).
 */
export const ASSIST_ROUTES: readonly RouteDef[] = [
  ...IMPORT_ROUTES,
];
