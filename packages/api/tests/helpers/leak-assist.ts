import type { App } from "../../src/http/context";
import type { Seeded } from "./seed";
import { call } from "./test-app";

type Role = "owner" | "hr" | "manager" | "employee";

/** `{id}` kinds of Plan 17's GET routes (null: no id in the path). */
export const ASSIST_ID_KIND: Record<string, string | null> = {
  listImports: null,
  getImport: "importBatch",
  downloadImportFindings: "importBatch",
  getImportReport: "importBatch",
  listParallelRuns: null,
  getParallelRun: "parallelRun",
  downloadParallelRun: "parallelRun",
};

/** Plan 17 GET routes the automatic loops skip (event streams). */
export const ASSIST_SKIP = new Set<string>([]);

/** Plan 17 query strings. */
export const ASSIST_QUERY: Record<string, string> = {};

export type AssistIds = Record<string, string>;

/** Plan 17 fixtures for the leak test: one id per kind. */
export async function assistFixtures(ctx: { app: App }, s: Seeded)
  : Promise<AssistIds> {
  const csv = "Emp No,Name\nE-1,Person 1\n";
  const r = await call(ctx.app, s.hr.token, s.companyId, "POST",
    "/v1/imports", { kind: "employees", fileName: "x.csv",
      contentBase64: Buffer.from(csv).toString("base64") });
  if (r.status !== 201) throw new Error(`import ${r.status} ${r.text}`);
  const m = await call(ctx.app, s.hr.token, s.companyId, "PUT",
    `/v1/imports/${r.body.id}/mapping`, { mapping: r.body.suggested });
  if (m.status !== 200) throw new Error(`map ${m.status} ${m.text}`);
  const pr = await call(ctx.app, s.hr.token, s.companyId, "POST",
    "/v1/imports", { kind: "payroll-results", fileName: "p.csv",
      contentBase64: Buffer.from("Emp No,Gross,Net\nE-1,1.00,1.00\n")
        .toString("base64") });
  await call(ctx.app, s.hr.token, s.companyId, "PUT",
    `/v1/imports/${pr.body.id}/mapping`, { mapping: pr.body.suggested });
  const run = await call(ctx.app, s.hr.token, s.companyId, "POST",
    "/v1/parallel-runs", { importId: pr.body.id,
      period: { year: 2026, month: 3 }, normalHoursPerDay: 8 });
  if (run.status !== 201) throw new Error(`run ${run.status} ${run.text}`);
  return { importBatch: r.body.id, parallelRun: run.body.id };
}

export const ASSIST_KINDS = ["importBatch", "parallelRun"];

/** Who may open each Plan 17 fixture (others get 404). */
export function assistVisible(role: Role, _kind: string): boolean {
  return role === "owner" || role === "hr";
}

/** Extra path parameters some Plan 17 routes take. */
export function assistPath(path: string): string {
  return path;
}
