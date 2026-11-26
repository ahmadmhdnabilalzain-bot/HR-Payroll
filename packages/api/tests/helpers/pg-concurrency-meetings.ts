import { expect, it } from "vitest";
import { fakeMeetings } from "./fake-meetings";
import { seedCompany } from "./seed";
import { seedMeeting } from "./seed-meetings";
import { call, makeApp } from "./test-app";
import type { DbPair } from "./test-db";

const CONSENT = (record: boolean) => ({ noticeVersion: "meetings-consent-v1",
  purposes: { record, transcribe: false, summarise: false } });

/** Plan 14 races that pglite cannot show (Review Focus 1). */
export function pgMeetingConcurrencyCases(open: () => Promise<DbPair>)
  : void {
  it("start and a withdrawal at once never leave an unconsented " +
    "recording", async () => {
    const pair = await open();
    const ctx = await makeApp({ db: pair.db, meetings: fakeMeetings() });
    const s = await seedCompany(ctx, "recrace");
    const start = new Date(ctx.clock.now.getTime() + 60_000).toISOString();
    const { meetingId } = await seedMeeting(ctx, s, { startsAt: start,
      recordingMode: "with-consent", lobby: false });
    ctx.clock.now = new Date(start);
    const as = (t: string, m: string, p: string, b?: unknown) =>
      call(ctx.app, t, s.companyId, m, `/v1/meetings/${meetingId}/${p}`, b);
    await as(s.manager.token, "POST", "join");
    await as(s.employee.token, "POST", "join");
    await as(s.manager.token, "PUT", "consent", CONSENT(true));
    await as(s.employee.token, "PUT", "consent", CONSENT(true));
    const [st, wd] = await Promise.all([
      as(s.manager.token, "POST", "recording/start"),
      as(s.employee.token, "PUT", "consent", CONSENT(false))]);
    expect(wd.status).toBe(200);
    expect([200, 409]).toContain(st.status);
    const active = await pair.admin.query(
      `SELECT 1 FROM meeting_recordings WHERE meeting_id = $1
       AND status IN ('starting', 'active')`, [meetingId]);
    expect(active).toEqual([]);
  });
}
