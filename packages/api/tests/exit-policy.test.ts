import { EXIT_NOTICE_MAX, EXIT_NOTICE_MIN } from "@payroll/contract";
import { NOTICE_MAX_DAYS, NOTICE_MIN_DAYS } from "@payroll/engine";
import { beforeAll, describe, expect, it } from "vitest";
import { withTenant } from "../src/db/tenant";
import { exitFixtures } from "./helpers/exit-fixtures";
import { seedCompany, type Seeded } from "./helpers/seed";
import { makeApp } from "./helpers/test-app";

/** The company's exit settings and the signed-document lock. */
type Ctx = Awaited<ReturnType<typeof makeApp>>;
let ctx: Ctx;
let s: Seeded;
let fx: ReturnType<typeof exitFixtures>;

const audits = () => withTenant(ctx.deps.db, { companyId: s.companyId,
  userId: null }, (tx) => tx.query<{ action: string; data: unknown }>(
  "SELECT action, data FROM audit_events ORDER BY seq"));

beforeAll(async () => {
  ctx = await makeApp();
  s = await seedCompany(ctx, "expol");
  fx = exitFixtures(ctx, s);
});

describe("exit settings", () => {
  it("exit_policy_notice_range_is_the_engines", () => {
    expect([EXIT_NOTICE_MIN, EXIT_NOTICE_MAX])
      .toEqual([NOTICE_MIN_DAYS, NOTICE_MAX_DAYS]);
  });

  it("exit_policy_defaults_match_the_screens", async () => {
    const r = await fx.must(fx.by(s.hr, "GET", "/v1/exit-policy"));
    expect(r).toEqual({ noticeDays: 40, dailyDivisor: 30,
      deductOwed: true, noticeOverrides: [], configured: false,
      setAt: null });
  });

  it("exit_policy_roles", async () => {
    for (const u of [s.manager, s.employee]) {
      const g = await fx.by(u, "GET", "/v1/exit-policy");
      expect(g.status).toBe(403);
      const p = await fx.by(u, "PUT", "/v1/exit-policy",
        { noticeDays: 45 });
      expect(p.status).toBe(403);
    }
  });

  it("exit_policy_put_range_and_audit", async () => {
    for (const bad of [{ noticeDays: 29 }, { noticeDays: 91 },
      { dailyDivisor: 27 }, { dailyDivisor: 32 }, {}]) {
      const r = await fx.by(s.hr, "PUT", "/v1/exit-policy", bad);
      expect(r.status, JSON.stringify(bad)).toBe(400);
    }
    const r = await fx.must(fx.by(s.hr, "PUT", "/v1/exit-policy",
      { noticeDays: 60, deductOwed: false }));
    expect(r).toMatchObject({ noticeDays: 60, dailyDivisor: 30,
      deductOwed: false, configured: true });
    const a = (await audits()).filter((e) => e.action === "exit.policy-set");
    expect(a.length).toBe(1);
    expect(a[0]!.data).toEqual({ changed: ["deductOwed", "noticeDays"],
      exitNoticeDays: 60, exitDivisor: 30, exitDeductOwed: false });
  });

  it("exit_notice_override_set_clear_and_audit", async () => {
    const id = await fx.staff();
    const set = await fx.must(fx.by(s.hr, "PUT",
      `/v1/exit-policy/notice/${id}`, { days: 75 }));
    expect(set.noticeOverrides).toEqual([{ employeeId: id, days: 75 }]);
    const bad = await fx.by(s.hr, "PUT", `/v1/exit-policy/notice/${id}`,
      { days: 20 });
    expect(bad.status).toBe(400);
    const gone = await fx.by(s.hr, "PUT",
      `/v1/exit-policy/notice/00000000-0000-4000-8000-00000000dead`,
      { days: 45 });
    expect(gone.status).toBe(404);
    const x = await fx.approvedExit(id, "2026-01-15");
    const st = await fx.must(fx.by(s.hr, "POST",
      `/v1/exits/${x.id}/settlement`,
      { unusedLeaveDays: 1, serviceUnpaidLeaveDays: 0 }));
    expect(st.settlement.policy).toEqual({ noticeDays: 75,
      noticeFromOverride: true, dailyDivisor: 30, deductOwed: false });
    const cleared = await fx.must(fx.by(s.hr, "PUT",
      `/v1/exit-policy/notice/${id}`, { days: null }));
    expect(cleared.noticeOverrides).toEqual([]);
    const names = (await audits()).map((e) => e.action);
    expect(names.filter((n) => n === "exit.notice-set").length).toBe(2);
  });

  it("exit_settlement_headline_unchanged_by_settings", async () => {
    // The notice, divisor and switch are recorded; the gratuity and leave
    // pay do not move with them.
    const a = await fx.approvedExit(await fx.staff(), "2026-01-15");
    const ra = await fx.must(fx.by(s.hr, "POST",
      `/v1/exits/${a.id}/settlement`,
      { unusedLeaveDays: 2, serviceUnpaidLeaveDays: 0 }));
    await fx.must(fx.by(s.hr, "PUT", "/v1/exit-policy",
      { noticeDays: 90, dailyDivisor: 31, deductOwed: true }));
    const rb = await fx.must(fx.by(s.hr, "POST",
      `/v1/exits/${a.id}/settlement`,
      { unusedLeaveDays: 2, serviceUnpaidLeaveDays: 0 }));
    expect(rb.settlement.settlement.total)
      .toBe(ra.settlement.settlement.total);
    expect(rb.settlement.policy.noticeDays).toBe(90);
  });
});

describe("the signed settlement document gates the visa step", () => {
  const visa = async (exitId: string) => {
    const t = await fx.must(fx.by(s.hr, "GET",
      `/v1/tasks?flowType=exit&flowId=${exitId}`));
    return t.items.find((x: { title: string }) => /visa/i.test(x.title));
  };
  const finish = (taskId: string) => fx.by(s.hr, "PATCH",
    `/v1/tasks/${taskId}`, { status: "done" });
  const sig = (id: string, b: unknown, u = s.hr) =>
    fx.by(u, "POST", `/v1/exits/${id}/settlement-signature`, b);

  it("exit_visa_step_refused_until_signed_then_allowed", async () => {
    const x = await fx.approvedExit(await fx.staff(), "2026-01-15");
    const task = await visa(x.id);
    const none = await finish(task.id);
    expect(none.status).toBe(409);
    expect(none.body.error.code).toBe("SETTLEMENT_NOT_SIGNED");
    await fx.must(fx.by(s.hr, "POST", `/v1/exits/${x.id}/settlement`,
      { unusedLeaveDays: 1, serviceUnpaidLeaveDays: 0 }));
    const still = await finish(task.id);
    expect(still.status).toBe(409);
    const ok = await fx.must(sig(x.id,
      { outcome: "signed", method: "paper" }));
    expect(ok.cancellationLocked).toBe(false);
    expect((await finish(task.id)).status).toBe(200);
    const undo = await fx.must(fx.by(s.hr, "POST",
      `/v1/exits/${x.id}/settlement-signature/undo`));
    expect(undo.cancellationLocked).toBe(true);
  });

  it("exit_visa_step_blocked_without_settlement_or_when_refused",
    async () => {
      const x = await fx.approvedExit(await fx.staff(), "2026-01-15");
      const early = await sig(x.id, { outcome: "signed", method: "paper" });
      expect(early.body.error.code).toBe("SETTLEMENT_REQUIRED");
      await fx.must(fx.by(s.hr, "POST", `/v1/exits/${x.id}/settlement`,
        { unusedLeaveDays: 1, serviceUnpaidLeaveDays: 0 }));
      const refused = await fx.must(sig(x.id,
        { outcome: "refused", method: "paper", note: "disputes it" }));
      expect(refused.cancellationLocked).toBe(true);
      const r = await finish((await visa(x.id)).id);
      expect(r.status).toBe(409);
      expect(r.body.error.code).toBe("SETTLEMENT_NOT_SIGNED");
    });

  it("exit_signature_out_of_date_after_a_new_settlement", async () => {
    const x = await fx.approvedExit(await fx.staff(), "2026-01-15");
    const body = { unusedLeaveDays: 1, serviceUnpaidLeaveDays: 0 };
    await fx.must(fx.by(s.hr, "POST", `/v1/exits/${x.id}/settlement`,
      body));
    const ok = await fx.must(sig(x.id,
      { outcome: "signed", method: "paper" }));
    expect(ok.cancellationLocked).toBe(false);
    await fx.must(fx.by(s.hr, "POST", `/v1/exits/${x.id}/settlement`,
      { ...body, unusedLeaveDays: 2 }));
    const view = await fx.must(fx.by(s.hr, "GET",
      `/v1/exits/${x.id}/settlement-signature`));
    expect(view).toMatchObject({ outOfDate: true,
      cancellationLocked: true });
    const r = await finish((await visa(x.id)).id);
    expect(r.status).toBe(409);
    // Signing the new version sets the old record aside.
    await fx.must(sig(x.id, { outcome: "signed", method: "paper" }));
    expect((await finish((await visa(x.id)).id)).status).toBe(200);
  });

  it("exit_close_needs_the_signature_too", async () => {
    const x = await fx.approvedExit(await fx.staff(), "2026-01-15");
    await fx.clearTasks(x.id);
    await fx.settle(x.id);
    await fx.must(fx.revoke(x.id, s.hr));
    await fx.must(fx.by(s.hr, "POST",
      `/v1/exits/${x.id}/settlement-signature/undo`));
    const r = await fx.by(s.hr, "POST", `/v1/exits/${x.id}/close`);
    expect(r.status).toBe(409);
    expect(r.body.error.code).toBe("SETTLEMENT_NOT_SIGNED");
    await fx.must(sig(x.id, { outcome: "signed", method: "paper" }));
    expect((await fx.by(s.hr, "POST", `/v1/exits/${x.id}/close`)).status)
      .toBe(200);
  });

  it("exit_signature_who_may_record_and_audit", async () => {
    const { employeeId, user } = await fx.withLogin();
    const x = await fx.approvedExit(employeeId, "2026-01-15");
    await fx.must(fx.by(s.hr, "POST", `/v1/exits/${x.id}/settlement`,
      { unusedLeaveDays: 1, serviceUnpaidLeaveDays: 0 }));
    const mgr = await sig(x.id, { outcome: "signed", method: "paper" },
      s.manager);
    expect([403, 404]).toContain(mgr.status);
    const paperByLeaver = await sig(x.id,
      { outcome: "signed", method: "paper" }, user);
    expect(paperByLeaver.status).toBe(403);
    expect(paperByLeaver.body.error.code).toBe("SIGNATURE_NOT_ALLOWED");
    const wrong = await sig(x.id, { outcome: "signed", method: "typed",
      typedName: "Someone Else" }, user);
    expect(wrong.status).toBe(400);
    const hrTyped = await sig(x.id, { outcome: "signed", method: "typed",
      typedName: "Leaver" });
    expect(hrTyped.body.error.code).toBe("SIGNATURE_NOT_ALLOWED");
    const typed = await fx.must(sig(x.id, { outcome: "signed",
      method: "typed", typedName: "  leaver " }, user));
    expect(typed.signature).toMatchObject({ outcome: "signed",
      method: "typed" });
    const a = (await audits()).filter((e) =>
      e.action === "exit.settlement-signature");
    expect(a.at(-1)!.data).toEqual({ sigOutcome: "signed",
      sigMethod: "typed", version: 1 });
  });
});
