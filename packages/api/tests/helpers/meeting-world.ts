import { withTenant } from "../../src/db/tenant";
import type { HandlerDeps } from "../../src/deps";
import type { Enter } from "../../src/http/context";
import { fakeMeetings, type FakeMeetingOpts } from "./fake-meetings";
import { member, seedCompany, type Seeded, type SeedUser } from "./seed";
import { seedMeeting, type MeetingOpts } from "./seed-meetings";
import { call, makeApp } from "./test-app";

export type Ctx = Awaited<ReturnType<typeof makeApp>>;

/** Who calls: a seeded role or any extra user. */
export type Who = "owner" | "hr" | "manager" | "employee" | SeedUser;

/**
 * A company, one meeting organised by the manager with the employee,
 * starting `leadMinutes` after seeding (sessions live 8 hours), and
 * helpers to call it and move the clock.
 */
export async function meetingWorld(o: MeetingOpts & FakeMeetingOpts &
  { leadMinutes?: number; third?: boolean } = {}) {
  const ctx = await makeApp({ meetings: fakeMeetings(o) });
  const s = await seedCompany(ctx, "room");
  const third = o.third ? await member(ctx, s.owner, s.companyId,
    "third.room@example.com", "employee") : null;
  const start = new Date(ctx.clock.now.getTime() +
    (o.leadMinutes ?? 20) * 60_000).toISOString();
  const { meetingId } = await seedMeeting(ctx, s, { ...o, startsAt: start,
    also: [...(o.also ?? []), ...(third ? [third.userId] : [])] });
  const token = (w: Who) => typeof w === "string" ? s[w].token : w.token;
  const base = `/v1/meetings/${meetingId}`;
  const as = (w: Who, method: string, path: string, body?: unknown) =>
    call(ctx.app, token(w), s.companyId, method, path === "" ? base
      : path.startsWith("/") ? path : `${base}/${path}`, body);
  const at = (iso: string) => { ctx.clock.now = new Date(iso); };
  const toStart = () => at(start);
  const rows = <T>(sql: string, args: unknown[] = []) =>
    withTenant(ctx.deps.db, { companyId: s.companyId, userId: null },
      (tx) => tx.query<T>(sql, args));
  const actions = async (action: string) => rows<{ data: unknown }>(
    "SELECT data FROM audit_events WHERE action = $1 ORDER BY seq",
    [action]);
  const consent = (w: Who, record: boolean, transcribe = false,
    summarise = false) => as(w, "PUT", "consent", {
    noticeVersion: "meetings-consent-v1",
    purposes: { record, transcribe, summarise } });
  return { ctx, s: s as Seeded, meetingId, start, third, as, at, toStart,
    rows, actions, consent, meet: ctx.meet, ...jobs(ctx) };
}

/** Background jobs as `main.ts jobs` runs them (enter, deps). */
export function jobs(ctx: Ctx) {
  const enter: Enter = (t, fn) => withTenant(ctx.deps.db, t, fn);
  const { db: _db, ...deps } = ctx.deps;
  return { enter, jobDeps: deps as HandlerDeps };
}
