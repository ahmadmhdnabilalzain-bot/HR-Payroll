import type { Hitter } from "./api-flow";

export interface AssistFlowCtx {
  /** Owner with an MFA session; a second owner (MFA). */
  owner: string;
  owner2: string;
  /** The employee user's token, user id and employee id. */
  emp: string;
  empUserId: string;
  employeeId: string;
  c: string;
}

const b64 = (s: string) => Buffer.from(s).toString("base64");

/** One happy-path call per Plan 17 import route. */
async function importFlow(hit: Hitter, f: AssistFlowCtx) {
  const csv = "Emp No,Name,Job,Nationality,Class,Joined\n" +
    "IMP-1,Imported One,Clerk,IN,expat-full-time,2024-01-01\n";
  const u = await hit("createImport", f.owner, f.c, {}, { kind: "employees",
    fileName: "staff.csv", contentBase64: b64(csv) });
  const id = u.body.id as string;
  await hit("listImports", f.owner, f.c);
  await hit("getImport", f.owner, f.c, { id });
  await hit("putImportMapping", f.owner, f.c, { id },
    { mapping: u.body.suggested });
  const v = await hit("validateImport", f.owner, f.c, { id });
  await hit("downloadImportFindings", f.owner, f.c, { id });
  await hit("commitImport", f.owner, f.c, { id },
    { planHash: v.body.planHash });
  await hit("getImportReport", f.owner, f.c, { id });
  await hit("rollbackImport", f.owner, f.c, { id },
    { reason: "Conformance" });
  const spare = await hit("createImport", f.owner, f.c, {},
    { kind: "employees", fileName: "spare.csv", contentBase64: b64(csv) });
  await hit("discardImport", f.owner, f.c, { id: spare.body.id });
  return id;
}

async function parallelFlow(hit: Hitter, f: AssistFlowCtx) {
  const u = await hit("createImport", f.owner, f.c, {}, {
    kind: "payroll-results", fileName: "pay.csv",
    contentBase64: b64("Emp No,Gross,Net\nE-1,5500.00,5500.00\n") });
  await hit("putImportMapping", f.owner, f.c, { id: u.body.id },
    { mapping: u.body.suggested });
  const r = await hit("createParallelRun", f.owner, f.c, {}, {
    importId: u.body.id, period: { year: 2026, month: 3 },
    normalHoursPerDay: 8 });
  const id = r.body.id as string;
  await hit("listParallelRuns", f.owner, f.c);
  await hit("getParallelRun", f.owner, f.c, { id });
  await hit("downloadParallelRun", f.owner, f.c, { id });
}

const ALL = { allStaff: true, departmentIds: [], employeeIds: [],
  roles: [] };

async function intranetFlow(hit: Hitter, f: AssistFlowCtx) {
  const n = await hit("createNews", f.owner, f.c, {}, { title: "Hello",
    body: "Welcome", audience: ALL, pinned: false });
  const id = n.body.id as string;
  await hit("updateNews", f.owner, f.c, { id }, { pinned: true });
  await hit("publishNews", f.owner, f.c, { id });
  await hit("listNews", f.emp, f.c);
  await hit("getNews", f.emp, f.c, { id });
  await hit("withdrawNews", f.owner, f.c, { id });
  await hit("createPage", f.owner, f.c, {}, { slug: "leave-policy",
    title: "Leave policy", body: "Annual leave carries over up to five " +
      "days.", audience: ALL, isPolicy: true, status: "published" });
  await hit("updatePage", f.owner, f.c, { slug: "leave-policy" },
    { title: "Leave policy 2026" });
  await hit("listPages", f.emp, f.c);
  await hit("getPage", f.emp, f.c, { slug: "leave-policy" });
  await hit("listPageVersions", f.owner, f.c, { slug: "leave-policy" });
  await hit("listDirectory", f.emp, f.c, {}, undefined, { query: "?q=e" });
  await hit("getMyDirectoryPrefs", f.emp, f.c);
  await hit("putMyDirectoryPrefs", f.emp, f.c, {}, { showEmail: true,
    showPhone: false, workPhone: null, showBirthday: true,
    birthday: { month: 3, day: 9 } });
  await hit("listCelebrations", f.emp, f.c, {}, undefined,
    { query: "?from=2026-03-01&to=2026-03-31" });
  const s = await hit("getIntranetSettings", f.owner, f.c);
  await hit("putIntranetSettings", f.owner, f.c, {}, {
    showAnniversaries: true, showBirthdays: true, version: s.body.version });
}

/** One happy-path call per Plan 17 route (each task appends). */
export async function assistFlow(hit: Hitter, f: AssistFlowCtx)
  : Promise<void> {
  await importFlow(hit, f);
  await parallelFlow(hit, f);
  await intranetFlow(hit, f);
}
