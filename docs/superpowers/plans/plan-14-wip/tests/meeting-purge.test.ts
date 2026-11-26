import { MEETING_DEFAULTS } from "@payroll/contract";
import { describe, expect, it } from "vitest";
import { purgeMeetingData } from "../src/meetings/purge";
import type { BlobStore } from "../src/storage/blob";
import { memoryBlobStore } from "../src/storage/blob";
import { summarisedWorld } from "./helpers/meeting-ai-summary";
import { call, login, PASSWORD } from "./helpers/test-app";

const DAY = 86_400_000;
type W = Awaited<ReturnType<typeof summarisedWorld>>;

/** A fresh (non-MFA) session after the clock moved past 8 hours. */
async function as(w: W, who: "manager" | "employee", path: string) {
  const l = await login(w.ctx.app, w.s[who].email, PASSWORD);
  return call(w.ctx.app, l.body.token, w.s.companyId, "GET",
    path.startsWith("/") ? path : `/v1/meetings/${w.meetingId}/${path}`);
}

async function confirmed(w: W): Promise<string> {
  const r = await w.as("manager", "POST",
    `action-items/${w.itemIds[0]}/confirm`,
    { assigneeUserId: w.s.employee.userId });
  if (r.status !== 200) throw new Error(r.text);
  return r.body.taskId as string;
}

async function ended(w: W): Promise<string> {
  await w.as("manager", "POST", "end");
  const [m] = await w.rows<{ ended_at: string }>(
    "SELECT ended_at FROM meetings WHERE id = $1", [w.meetingId]);
  return m!.ended_at;
}

const blobCount = (w: W) => [...(w.ctx.deps.blobs as unknown as {
  dump(): Map<string, Uint8Array> }).dump().keys()]
  .filter((k) => k.includes("/meetings/")).length;

describe("meeting retention and erasure", () => {
  it("retention_purges_and_withdrawal_erases (a: retention)", async () => {
    const w = await summarisedWorld();
    const taskId = await confirmed(w);
    const end = Date.parse(await ended(w));
    w.at(new Date(end + 29 * DAY).toISOString());
    expect(await purgeMeetingData(w.enter, w.jobDeps)).toEqual({
      meetings: 0 });
    expect(blobCount(w)).toBe(1);
    w.at(new Date(end + 31 * DAY).toISOString());
    expect(await purgeMeetingData(w.enter, w.jobDeps)).toEqual({
      meetings: 1 });
    expect(blobCount(w)).toBe(0);
    const recs = await as(w, "employee", "recordings");
    expect(recs.body.items[0].status).toBe("purged");
    const t = await as(w, "employee", "transcript");
    expect(t.body.status).toBe("purged");
    expect(t.body.segments).toEqual([]);
    const s = await as(w, "employee", "summary");
    expect(s.body.points).toEqual([]);
    const byStatus = Object.fromEntries(s.body.items.map((i: {
      status: string; taskId: string | null; evidence: { quote: string;
        segmentText: string }; text: string }) => [i.status, i]));
    expect(byStatus.confirmed.taskId).toBe(taskId);
    expect(byStatus.confirmed.text).toBe("Send the budget");
    expect(byStatus.confirmed.evidence.quote).toBe("");
    expect(byStatus.purged.evidence).toMatchObject({ quote: "",
      segmentText: "" });
    expect((await as(w, "employee", `/v1/tasks/${taskId}`)).status)
      .toBe(200);
    expect(await w.actions("meeting.data-purged")).toEqual([{ data: {
      purgedKinds: ["recording", "transcript", "summary", "items"],
      purgeReason: "retention" } }]);
  });

  it("(b) a recording-consent withdrawal after the meeting erases it",
    async () => {
      const w = await summarisedWorld();
      await ended(w);
      const wd = await w.consent("employee", false);
      expect(wd.status, wd.text).toBe(200);
      expect(await purgeMeetingData(w.enter, w.jobDeps)).toEqual({
        meetings: 1 });
      expect(blobCount(w)).toBe(0);
      const t = await w.as("manager", "GET", "transcript");
      expect(t.body.status).toBe("purged");
      expect((await w.as("manager", "GET", "summary")).body.status)
        .toBe("purged");
      expect(await w.actions("meeting.data-purged")).toEqual([{ data: {
        purgedKinds: ["recording", "transcript", "summary", "items"],
        purgeReason: "consent-withdrawn" } }]);
    });

  it("(c) no retention means nothing can be recorded at all", async () => {
    const w = await summarisedWorld();
    const g = await w.as("owner", "GET", "/v1/meeting-settings");
    const r = await w.as("owner", "PUT", "/v1/meeting-settings", {
      ...MEETING_DEFAULTS, meetingsEnabled: true, recordingAllowed: true,
      retentionDays: null, expectedVersion: g.body.version });
    expect(r.body.error.code).toBe("RETENTION_REQUIRED");
  });

  it("purge_idempotent", async () => {
    const w = await summarisedWorld();
    await ended(w);
    await w.consent("employee", false);
    await purgeMeetingData(w.enter, w.jobDeps);
    expect(await purgeMeetingData(w.enter, w.jobDeps)).toEqual({
      meetings: 0 });
    expect((await w.actions("meeting.data-purged")).length).toBe(1);
  });

  it("purge_blob_failure_retries", async () => {
    const mem = memoryBlobStore();
    let fail = true;
    const blobs: BlobStore = { put: mem.put, get: mem.get,
      delete: async (k) => {
        if (fail && k.includes("/meetings/")) {
          fail = false;
          throw new Error("disk busy");
        }
        return mem.delete(k);
      } };
    const w = await summarisedWorld({ blobs });
    await ended(w);
    await w.consent("employee", false);
    await purgeMeetingData(w.enter, w.jobDeps);
    const before = await w.rows<{ status: string }>(
      "SELECT status FROM meeting_recordings");
    expect(before.map((r) => r.status)).not.toContain("purged");
    expect((await w.as("manager", "GET", "transcript")).body.status)
      .not.toBe("purged");
    await purgeMeetingData(w.enter, w.jobDeps);
    const after = await w.rows<{ status: string }>(
      "SELECT status FROM meeting_recordings");
    expect(after.map((r) => r.status)).toEqual(["purged"]);
  });

  it("retention_lowered_applies", async () => {
    const w = await summarisedWorld();
    const end = Date.parse(await ended(w));
    w.at(new Date(end + 10 * DAY).toISOString());
    expect((await purgeMeetingData(w.enter, w.jobDeps)).meetings).toBe(0);
    await w.rows(
      `UPDATE meeting_settings SET body = jsonb_set(body,
         '{retentionDays}', '7'::jsonb)`);
    expect((await purgeMeetingData(w.enter, w.jobDeps)).meetings).toBe(1);
  });
});
