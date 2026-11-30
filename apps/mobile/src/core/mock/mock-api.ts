import type { MobileApi } from "../api";
import type { Clock } from "../clock";
import { approvalsOf, awayOf, decideOf } from "./approvals";
import { punchOf, todayOf } from "./clock-state";
import { makeCtx } from "./ctx";
import { homeOf } from "./home";
import {
  announcementsOf, messagesOf, papersOf, signDocsOf, tasksOf,
} from "./inbox";
import { balancesOf, requestLeaveOf, requestsOf } from "./leave";
import { listPeople } from "./people";
import { payslipOf, payslipsOf } from "./payslips";
import { expiriesOf, teamTodayOf, waitingOf } from "./team";

/**
 * The MOCK client: the whole MobileApi from the fictional demo company.
 * State (punches, decisions, new leave) lives in this one instance;
 * two instances never share it, and no instance reads the time.
 */
export function createMockApi(opts?: { clock?: Clock }): MobileApi {
  const ctx = makeCtx(opts?.clock ?? null);
  const run = <T>(f: () => T): Promise<T> => {
    try { return Promise.resolve(f()); } catch (e) {
      return Promise.reject(e);
    }
  };
  return {
    people: () => run(() => listPeople(ctx)),
    home: (id) => run(() => homeOf(ctx, id)),
    today: (id) => run(() => todayOf(ctx, id)),
    punch: (id, kind, minute) => run(() => punchOf(ctx, id, kind, minute)),
    leaveBalances: (id) => run(() => balancesOf(ctx, id)),
    requestLeave: (id, input) => run(() => requestLeaveOf(ctx, id, input)),
    myRequests: (id) => run(() => requestsOf(ctx, id)),
    payslips: (id) => run(() => payslipsOf(ctx, id)),
    payslip: (id, slip) => run(() => payslipOf(ctx, id, slip)),
    announcements: (id) => run(() => announcementsOf(ctx, id)),
    messages: (id) => run(() => messagesOf(ctx, id)),
    tasks: (id) => run(() => tasksOf(ctx, id)),
    documentsToSign: (id) => run(() => signDocsOf(ctx, id)),
    papers: (id) => run(() => papersOf(ctx, id)),
    approvals: (id) => run(() => approvalsOf(ctx, id)),
    decide: (id, item, d) => run(() => decideOf(ctx, id, item, d)),
    whoIsAway: (id) => run(() => awayOf(ctx, id)),
    teamToday: (id) => run(() => teamTodayOf(ctx, id)),
    waiting: (id) => run(() => waitingOf(ctx, id)),
    expiries: (id) => run(() => expiriesOf(ctx, id)),
  };
}
