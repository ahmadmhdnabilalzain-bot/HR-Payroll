import {
  MEETING_DEFAULTS,
  MEETINGS_BLOCKED_NOTE,
} from "@payroll/contract";
import { describe, expect, it } from "vitest";
import { withTenant } from "../src/db/tenant";
import { meetingAudit } from "../src/meetings/audit";
import { fakeMeetings, type FakeMeetingOpts } from "./helpers/fake-meetings";
import { seedCompany } from "./helpers/seed";
import { call, login, makeApp, PASSWORD } from "./helpers/test-app";

const S = "/v1/meeting-settings";

async function world(opts: FakeMeetingOpts = {}) {
  const ctx = await makeApp({ meetings: fakeMeetings(opts) });
  const s = await seedCompany(ctx, "meet");
  const as = (token: string, method: string, path: string, body?: unknown) =>
    call(ctx.app, token, s.companyId, method, path, body);
  const put = (body: Record<string, unknown>, version = 0,
    token = s.owner.token) => as(token, "PUT", S,
    { ...MEETING_DEFAULTS, ...body, expectedVersion: version });
  return { ctx, s, as, put };
}

describe("meeting settings", () => {
  it("settings_defaults_no_retention", async () => {
    const { s, as } = await world();
    const r = await as(s.hr.token, "GET", S);
    expect(r.status, r.text).toBe(200);
    expect(r.body.version).toBe(0);
    expect(r.body.retentionDays).toBeNull();
    expect(r.body.meetingsEnabled).toBe(false);
    expect(r.body.launch.open).toBe(true);
    expect(r.body.launch.note).not.toMatch(/lawful|permitted|compliant/i);
  });

  it("settings_launch_gate_blocks", async () => {
    const { s, as, put } = await world({ launchOpen: false });
    const r = await put({ meetingsEnabled: true });
    expect(r.status).toBe(409);
    expect(r.body.error.code).toBe("MEETINGS_LAUNCH_BLOCKED");
    const g = await as(s.hr.token, "GET", S);
    expect(g.body.launch).toEqual({ open: false,
      note: MEETINGS_BLOCKED_NOTE });
    const off = await put({ retentionDays: 30 });
    expect(off.status, off.text).toBe(200);
  });

  it("settings_retention_required", async () => {
    const { put } = await world();
    const on = { meetingsEnabled: true, recordingAllowed: true };
    const r = await put(on);
    expect(r.status).toBe(409);
    expect(r.body.error.code).toBe("RETENTION_REQUIRED");
    const ok = await put({ ...on, retentionDays: 30 });
    expect(ok.status, ok.text).toBe(200);
    expect(ok.body.version).toBe(1);
  });

  it("settings_dependencies", async () => {
    const { put } = await world();
    const r = await put({ meetingsEnabled: true,
      transcriptionAllowed: true, retentionDays: 30 });
    expect(r.status).toBe(409);
    expect(r.body.error.code).toBe("SETTING_DEPENDENCY");
    expect(r.body.error.detail).toEqual({ field: "transcriptionAllowed" });
    const rec = await put({ recordingAllowed: true, retentionDays: 30 });
    expect(rec.body.error.detail).toEqual({ field: "recordingAllowed" });
  });

  it("settings_provider_required", async () => {
    const { put } = await world({ language: false });
    const r = await put({ meetingsEnabled: true, recordingAllowed: true,
      transcriptionAllowed: true, summariesAllowed: true,
      retentionDays: 30 });
    expect(r.status).toBe(409);
    expect(r.body.error.code).toBe("MEETING_PROVIDER_NOT_CONFIGURED");
    expect(r.body.error.detail).toEqual({ provider: "language" });
  });

  it("settings_owner_mfa", async () => {
    const { ctx, s, put } = await world();
    const hr = await put({ retentionDays: 10 }, 0, s.hr.token);
    expect(hr.status).toBe(403);
    expect(hr.body.error.code).toBe("FORBIDDEN");
    const plain = await login(ctx.app, s.owner.email, PASSWORD);
    const noMfa = await put({ retentionDays: 10 }, 0, plain.body.token);
    expect(noMfa.body.error.code).toBe("MFA_REQUIRED");
    expect((await put({ retentionDays: 10 })).status).toBe(200);
    const stale = await put({ retentionDays: 11 }, 0);
    expect(stale.body.error.code).toBe("SETTINGS_VERSION_CONFLICT");
  });

  it("settings_audit_names_only", async () => {
    const { ctx, s, put } = await world();
    await put({ meetingsEnabled: true, retentionDays: 30 });
    const rows = await withTenant(ctx.deps.db, { companyId: s.companyId,
      userId: null }, (tx) => tx.query<{ data: unknown }>(
      `SELECT data FROM audit_events
       WHERE action = 'meeting.settings-updated'`));
    expect(rows.map((r) => r.data)).toEqual([
      { changed: ["meetingsEnabled", "retentionDays"] }]);
    await expect(withTenant(ctx.deps.db, { companyId: s.companyId,
      userId: null }, (tx) => meetingAudit(tx, { companyId: s.companyId,
      at: ctx.clock.now.toISOString(), actorUserId: null,
      action: "meeting.x", entityType: "meeting", entityId: null,
      data: { nested: { quote: "x" } } as never })))
      .rejects.toMatchObject({ code: "AUDIT_SENSITIVE_DATA" });
  });

  it("compliance_page", async () => {
    const { s, as } = await world({ media: false });
    const r = await as(s.hr.token, "GET", "/v1/meeting-compliance");
    expect(r.status, r.text).toBe(200);
    expect(r.body.processors.length).toBe(5);
    expect(r.body.checklist.length).toBe(7);
    expect(r.body.configured.media).toBeNull();
    expect(r.body.configured.transcription).toBe("fake-asr");
    const e = await as(s.employee.token, "GET", "/v1/meeting-compliance");
    expect(e.status).toBe(403);
  });
});
