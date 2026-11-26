import {
  ANONYMITY_NOTE,
  ENPS_NOTE,
  type SurveyQuestion,
  type SurveyResponseCreate,
  type SurveyResults,
} from "@payroll/contract";
import type { ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";
import { audit } from "./audit";
import { co, selfEmployee, today, type IdCtx } from "./ctx";
import { allowedValues, questionResult } from "./survey-stats";
import { suppressGroups, type Group } from "./suppression";
import { dateOf, surveyRow } from "./surveys";

/** A random v4 uuid: a response id never says when it was written. */
function randomId(ctx: ReqCtx): string {
  const b = ctx.deps.randomBytes(16);
  b[6] = (b[6]! & 0x0f) | 0x40;
  b[8] = (b[8]! & 0x3f) | 0x80;
  const h = [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-` +
    `${h.slice(16, 20)}-${h.slice(20)}`;
}

/** Every question answered exactly once with an allowed value. */
function checkAnswers(qs: SurveyQuestion[], b: SurveyResponseCreate) {
  const ok = b.answers.length === qs.length && qs.every((q) => {
    const a = b.answers.filter((x) => x.questionId === q.id);
    return a.length === 1 && allowedValues(q.kind).includes(a[0]!.value);
  });
  if (!ok) throw new ApiError("ANSWER_INVALID");
  return Object.fromEntries(qs.map((q) => [q.id,
    b.answers.find((x) => x.questionId === q.id)!.value]));
}

/**
 * One answer per invitee. Participation and the response are written
 * in one transaction; neither row has a time, the response has no
 * person, and no audit event is written.
 */
export async function respondSurvey(ctx: IdCtx<SurveyResponseCreate>) {
  const me = selfEmployee(ctx);
  const s = await surveyRow(ctx, ctx.params.id);
  const closes = dateOf(s.closes_on);
  if (s.status !== "open" || (closes !== null && today(ctx) > closes)) {
    throw new ApiError("SURVEY_NOT_OPEN");
  }
  const [inv] = await ctx.tx.query(`SELECT 1 FROM survey_invitees
    WHERE company_id = $1 AND survey_id = $2 AND employee_id = $3`,
  [co(ctx), s.id, me]);
  if (inv === undefined) throw new ApiError("NOT_FOUND");
  const answers = checkAnswers(s.questions, ctx.body);
  const won = await ctx.tx.query(
    `INSERT INTO survey_participation (company_id, survey_id, employee_id)
     VALUES ($1, $2, $3) ON CONFLICT DO NOTHING RETURNING survey_id`,
    [co(ctx), s.id, me]);
  if (won.length === 0) throw new ApiError("ALREADY_RESPONDED");
  const [e] = await ctx.tx.query<{ department_id: string | null }>(
    "SELECT department_id FROM employees WHERE company_id = $1 AND id = $2",
    [co(ctx), me]);
  await ctx.tx.query(
    `INSERT INTO survey_responses (id, company_id, survey_id, group_key,
       answers) VALUES ($1, $2, $3, $4, $5)`,
    [randomId(ctx), co(ctx), s.id, e?.department_id ?? "none",
      JSON.stringify(answers)]);
  return { received: true as const, note: ANONYMITY_NOTE };
}

type Answers = Record<string, number>;

const resultsOf = (qs: SurveyQuestion[], rs: Answers[]) =>
  qs.map((q) => questionResult(q, rs.map((r) => r[q.id]!)));

/** Closed only; overall and teams at or above the snapshotted minimum. */
export async function surveyResults(ctx: IdCtx): Promise<SurveyResults> {
  const s = await surveyRow(ctx, ctx.params.id);
  if (s.status !== "closed") throw new ApiError("SURVEY_NOT_CLOSED");
  const min = s.min_group_size ?? 0;
  const rows = await ctx.tx.query<{ group_key: string; answers: Answers }>(
    `SELECT group_key, answers FROM survey_responses WHERE company_id = $1
     AND survey_id = $2`, [co(ctx), s.id]);
  const names = new Map((await ctx.tx.query<{ id: string; name: string }>(
    "SELECT id, name FROM departments WHERE company_id = $1", [co(ctx)]))
    .map((d) => [d.id, d.name]));
  const nameOf = (k: string) => k === "none" ? "No department"
    : names.get(k) ?? "Former team";
  const keys = [...new Set(rows.map((r) => r.group_key))];
  const groups: Group[] = keys.map((key) => ({ key, name: nameOf(key),
    count: rows.filter((r) => r.group_key === key).length }));
  const cut = suppressGroups(groups, min);
  const of = (ks: string[]) => rows.filter((r) => ks.includes(r.group_key))
    .map((r) => r.answers);
  const out = cut.shown.map((k) => ({ name: nameOf(k),
    responseCount: of([k]).length, mergedGroups: [] as string[],
    questions: resultsOf(s.questions, of([k])) }));
  if (cut.other !== null) {
    out.push({ name: "Other teams", responseCount: of(cut.other).length,
      mergedGroups: cut.other.map(nameOf),
      questions: resultsOf(s.questions, of(cut.other)) });
  }
  await audit(ctx, "survey.results.viewed", "survey", s.id);
  const invited = s.invited_count ?? 0;
  return { surveyId: s.id, minGroupSize: min, invitedCount: invited,
    responseCount: rows.length,
    responseRate: invited === 0 ? 0 : Math.floor(rows.length * 100 / invited),
    overall: rows.length < min ? null
      : resultsOf(s.questions, rows.map((r) => r.answers)),
    groups: out, hiddenGroupCount: cut.hidden.length,
    notes: [ANONYMITY_NOTE, ENPS_NOTE] };
}
