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
  listNews: null,
  getNews: "newsPost",
  listPages: null,
  getPage: null,
  listPageVersions: null,
  listDirectory: null,
  getMyDirectoryPrefs: null,
  listCelebrations: null,
  getIntranetSettings: null,
  listChannels: null,
  getChannel: "chatChannel",
  listMessages: "chatChannel",
  listModeration: null,
  downloadChatFile: "chatMessage",
  chatSync: null,
  getChatSettings: null,
};

let chatFileId = "";

/** A public channel with one message carrying an uploaded file. */
async function chatFixtures(ctx: { app: App }, s: Seeded) {
  const ch = await call(ctx.app, s.hr.token, s.companyId, "POST",
    "/v1/chat/channels", { kind: "public", name: "leak-general" });
  const f = await call(ctx.app, s.hr.token, s.companyId, "POST",
    "/v1/files", { name: "a.pdf", contentBase64: Buffer.from(
      "%PDF-1.4\n%%EOF\n").toString("base64") });
  chatFileId = f.body.id;
  const m = await call(ctx.app, s.hr.token, s.companyId, "POST",
    `/v1/chat/channels/${ch.body.id}/messages`, { body: "Hello",
      clientId: "leak", files: [{ kind: "upload", fileId: f.body.id }] });
  if (m.status !== 201) throw new Error(`chat ${m.status} ${m.text}`);
  return { chatChannel: ch.body.id as string,
    chatMessage: m.body.id as string };
}

/** Plan 17 routes about the caller's own employee (owner, hr: 422). */
export const ASSIST_SELF = new Set(["getMyDirectoryPrefs"]);

const ALL = { allStaff: true, departmentIds: [], employeeIds: [],
  roles: [] };

/** A published all-staff post and page (every role may read them). */
async function intranetFixtures(ctx: { app: App }, s: Seeded) {
  const n = await call(ctx.app, s.hr.token, s.companyId, "POST",
    "/v1/intranet/news", { title: "Leak news", body: "Hello",
      audience: ALL, pinned: false });
  await call(ctx.app, s.hr.token, s.companyId, "POST",
    `/v1/intranet/news/${n.body.id}/publish`);
  const p = await call(ctx.app, s.hr.token, s.companyId, "POST",
    "/v1/intranet/pages", { slug: "leak-policy", title: "Policy",
      body: "Text", audience: ALL, isPolicy: true, status: "published" });
  if (p.status !== 201) throw new Error(`page ${p.status} ${p.text}`);
  return { newsPost: n.body.id as string };
}

/** Plan 17 GET routes the automatic loops skip (event streams). */
export const ASSIST_SKIP = new Set<string>(["chatStream"]);

/** Plan 17 query strings. */
export const ASSIST_QUERY: Record<string, string> = {
  listCelebrations: "?from=2026-03-01&to=2026-03-31",
  chatSync: "?cursor=0",
};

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
  return { importBatch: r.body.id, parallelRun: run.body.id,
    ...await intranetFixtures(ctx, s), ...await chatFixtures(ctx, s) };
}

export const ASSIST_KINDS = ["importBatch", "parallelRun", "newsPost",
  "chatChannel", "chatMessage"];

/** Fixtures every role may open. */
const OPEN_KINDS = ["newsPost", "chatChannel", "chatMessage"];

/** Who may open each Plan 17 fixture (others get 404). */
export function assistVisible(role: Role, kind: string): boolean {
  return OPEN_KINDS.includes(kind) || role === "owner" || role === "hr";
}

/** Extra path parameters some Plan 17 routes take. */
export function assistPath(path: string): string {
  return path.replace("{slug}", "leak-policy")
    .replace("{fileId}", chatFileId);
}
