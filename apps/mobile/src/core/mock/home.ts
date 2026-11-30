import type { HomeJob, HomeView, JobId, RoleId } from "../views";
import { approvalsOf, awayOf } from "./approvals";
import type { MockCtx } from "./ctx";
import {
  announcementsOf, messagesOf, papersOf, signDocsOf, tasksOf,
} from "./inbox";
import { requestsOf } from "./leave";
import { personOf } from "./people";
import { expiriesOf, teamTodayOf, waitingOf } from "./team";

const JOBS: Record<RoleId, JobId[]> = {
  employee: ["today", "leave", "payslips", "requests", "announcements",
    "messages", "tasks", "sign", "papers"],
  manager: ["approvals", "away", "team", "today", "leave", "payslips"],
  hr: ["waiting", "expiries", "approvals", "today", "payslips"],
  gm: ["approvals", "waiting", "expiries", "today", "payslips"],
};

type Counter = (ctx: MockCtx, id: string) => number;

/** Counts only, never money; jobs without a count are absent. */
const COUNTS: Partial<Record<JobId, Counter>> = {
  tasks: (x, id) => tasksOf(x, id).length,
  approvals: (x, id) => approvalsOf(x, id).length,
  announcements: (x, id) => announcementsOf(x, id).length,
  messages: (x, id) => messagesOf(x, id).length,
  requests: (x, id) => requestsOf(x, id)
    .filter((r) => r.status === "pending").length,
  sign: (x, id) => signDocsOf(x, id).filter((d) => !d.signed).length,
  papers: (x, id) => papersOf(x, id)
    .filter((p) => p.state !== "valid").length,
  away: (x, id) => awayOf(x, id).length,
  team: (x, id) => teamTodayOf(x, id).length,
  waiting: (x, id) => waitingOf(x, id).length,
  expiries: (x, id) => expiriesOf(x, id).length,
};

/** A count of zero shows no badge. */
function jobOf(ctx: MockCtx, id: string, job: JobId): HomeJob {
  const n = COUNTS[job]?.(ctx, id) ?? 0;
  return { id: job, badge: n > 0 ? n : null };
}

export function homeOf(ctx: MockCtx, id: string): HomeView {
  const person = personOf(ctx, id);
  return { person, jobs: JOBS[person.role].map((j) => jobOf(ctx, id, j)) };
}
