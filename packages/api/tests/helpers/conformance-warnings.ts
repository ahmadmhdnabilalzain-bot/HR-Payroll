import { join, mfaToken, type Hitter } from "./api-flow";
import type { makeApp } from "./test-app";

type Ctx = Awaited<ReturnType<typeof makeApp>>;

/** One successful call to each warnings and justification route. */
export async function warningsFlow(ctx: Ctx, hit: Hitter,
  o: { owner: string; emp: string; c: string; empId: string })
  : Promise<void> {
  const j = await join(hit, o.owner, o.c, "warn-hr@example.com", "hr");
  const hr = await mfaToken(ctx, hit, j.body.token, "warn-hr@example.com");
  const s = await hit("getWarningSettings", o.owner, o.c);
  await hit("putWarningSettings", hr, o.c, {}, {
    rules: s.body.rules, ladder: s.body.ladder,
    ladderDays: s.body.ladderDays, standardMinutes: 480,
    discoverDays: 30, imposeDays: 60, templates: s.body.templates,
    expectedVersion: s.body.version,
    deductionCap: { capDays: 5, capPercent: null } });
  await hit("listWarningSuggestions", hr, o.c);
  const made = await hit("createWarningCase", hr, o.c, {}, {
    employeeId: o.empId, ruleId: "manual", evidence: ["2026-02-02"],
    decision: "book" });
  const id = made.body.id as string;
  await hit("listWarningCases", hr, o.c);
  await hit("getWarningCase", o.emp, o.c, { id });
  await hit("recordWarningStatement", o.emp, o.c, { id },
    { text: "My statement." });
  await hit("editWarningLetter", hr, o.c, { id },
    { en: "Letter text", ar: "نص الخطاب" });
  await hit("setWarningSanction", hr, o.c, { id },
    { kind: "suspension", days: 2 });
  await hit("issueWarningCase", hr, o.c, { id });
  await hit("fileWarningGrievance", o.emp, o.c, { id },
    { text: "A grievance." });
  await hit("answerWarningGrievance", hr, o.c, { id },
    { text: "The answer." });
  await hit("revokeWarningCase", hr, o.c, { id },
    { reason: "Taken back." });
  const d = await hit("submitDayJustification", o.emp, o.c, {},
    { date: "2026-02-03", factKind: "absence", reason: "A reason." });
  await hit("listDayJustifications", hr, o.c);
  await hit("decideDayJustification", hr, o.c, { id: d.body.id },
    { accept: true });
}
