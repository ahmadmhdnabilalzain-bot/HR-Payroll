import { calculateNotice, EMPLOYMENT_PACKS } from "@payroll/engine";
import { describe, expect, it } from "vitest";
import {
  inWorld,
  postInbound,
  postmarkPayload,
  SARA,
  type InWorld,
} from "./helpers/email-in";
import { call } from "./helpers/test-app";

const MIN = EMPLOYMENT_PACKS[0]!.params.empNoticeMinDays!.value as number;

const mail = (w: InWorld, o: Partial<Parameters<typeof postmarkPayload>[0]>
  & { text?: string } = {}) => {
  const p = postmarkPayload({ from: SARA, hash: w.hash, ...o,
    subject: o.subject ?? "Notice of resignation" });
  p.TextBody = o.text ?? "I resign. My last working day will be " +
    "2027-01-31.";
  return p;
};

const get = (w: InWorld, id: string) => call(w.ctx.app, w.s.hr.token,
  w.s.companyId, "GET", `/v1/inbound/items/${id}`);
const act = (w: InWorld, id: string, what: string, body: unknown,
  token = w.s.hr.token) => call(w.ctx.app, token, w.s.companyId, "POST",
  `/v1/inbound/items/${id}/${what}`, body);
const audits = async (w: InWorld) => (await call(w.ctx.app,
  w.s.owner.token, w.s.companyId, "GET", "/v1/audit-events?limit=200"))
  .body.items as { action: string; data: Record<string, unknown> }[];

async function withTerms(w: InWorld) {
  const r = await call(w.ctx.app, w.s.hr.token, w.s.companyId, "PUT",
    `/v1/employees/${w.s.emp.report}/terms`,
    { probationMonths: 0, contractNoticeDays: MIN });
  expect(r.status, r.text).toBe(200);
}

describe("email-in resignation mail", () => {
  it("a known, authenticated employee gives a resignation-mail item",
    async () => {
      const w = await inWorld("rma");
      await withTerms(w);
      await postInbound(w.ctx, mail(w));
      const [it0] = await w.items();
      expect(it0).toMatchObject({ kind: "resignation-mail",
        status: "received", matchedEmployee: { employeeId: w.s.emp.report },
        resignation: { statedLastWorkingDay: "2027-01-31", exitId: null } });
      expect(it0.resignation.note).toMatch(/not a signed resignation/);
      const given = it0.resignation.suggestedNoticeGivenDate as string;
      const n = calculateNotice({ kind: "resignation",
        joiningDate: "2019-01-01", noticeGivenDate: given,
        probationEndDate: null, contractNoticeDays: MIN,
        agreedNoticeDays: null }, EMPLOYMENT_PACKS).value;
      expect(it0.resignation.noticePreview).toMatchObject({
        noticeDays: n.noticeDays, lastWorkingDate: n.lastWorkingDate });
      expect((await audits(w)).map((a) => a.action))
        .toContain("inbound.resignation-classified");
    });

  it("an unknown sender and a spoofed sender create nothing", async () => {
    const w = await inWorld("rmb");
    await postInbound(w.ctx, mail(w, { from: "x@evil.test", id: "m1" }));
    await postInbound(w.ctx, mail(w, { spf: "fail", id: "m2" }));
    const rows = await w.items();
    expect(rows.map((r: { status: string }) => r.status).sort())
      .toEqual(["rejected", "rejected"]);
    expect(rows.every((r: { kind: string }) => r.kind === "document"))
      .toBe(true);
    expect(rows.every((r: { resignation: unknown }) =>
      r.resignation === null)).toBe(true);
  });

  it("an unverified sender stays an ordinary item", async () => {
    const w = await inWorld("rmc");
    await postInbound(w.ctx, mail(w, { spf: "pass", dkim: "none",
      domain: "other.test", dmarc: "none" }));
    const [r] = await w.items();
    expect(r.status).toBe("received");
    expect(r.flags).toContain("SENDER_UNVERIFIED");
    expect(r.kind).toBe("document");
  });

  it("forwarded and plain mail stay documents; no date gives null",
    async () => {
      const w = await inWorld("rmd");
      await postInbound(w.ctx, mail(w, { id: "f1", subject: "Fwd: Notice",
        text: "I resign" }));
      await postInbound(w.ctx, mail(w, { id: "f2", subject: "Taxi",
        text: "See attached." }));
      await postInbound(w.ctx, mail(w, { id: "f3", text: "I resign." }));
      const rows = await w.items();
      const kinds = rows.map((r: { kind: string }) => r.kind).sort();
      expect(kinds).toEqual(["document", "document", "resignation-mail"]);
      const r = rows.find((x: { kind: string }) =>
        x.kind === "resignation-mail");
      expect(r.resignation.statedLastWorkingDay).toBeNull();
    });

  it("the same message id twice makes one item", async () => {
    const w = await inWorld("rme");
    await postInbound(w.ctx, mail(w, { id: "same" }));
    await postInbound(w.ctx, mail(w, { id: "same" }));
    expect(await w.items()).toHaveLength(1);
  });

  it("opens as a resignation request, once, with an audit trail",
    async () => {
      const w = await inWorld("rmf");
      await withTerms(w);
      await postInbound(w.ctx, mail(w));
      const [r0] = await w.items();
      const given = r0.resignation.suggestedNoticeGivenDate as string;
      expect((await act(w, r0.id, "open-resignation",
        { noticeGivenDate: given }, w.s.employee.token)).status).toBe(403);
      const r = await act(w, r0.id, "open-resignation",
        { noticeGivenDate: given });
      expect(r.status, r.text).toBe(200);
      expect(r.body).toMatchObject({ status: "accepted",
        decision: { as: "resignation-request" } });
      const exitId = r.body.decision.exitId as string;
      expect(r.body.resignation.exitId).toBe(exitId);
      const x = await call(w.ctx.app, w.s.hr.token, w.s.companyId, "GET",
        `/v1/exits/${exitId}`);
      expect(x.body).toMatchObject({ kind: "resignation",
        status: "requested", employeeId: w.s.emp.report });
      expect((await act(w, r0.id, "open-resignation",
        { noticeGivenDate: given })).status).toBe(409);
      const a = await audits(w);
      expect(a.map((e) => e.action)).toEqual(expect.arrayContaining([
        "exit.requested", "inbound.resignation-opened"]));
    });

  it("declines with an audit entry; a document cannot be opened",
    async () => {
      const w = await inWorld("rmg");
      await postInbound(w.ctx, mail(w));
      await postInbound(w.ctx, mail(w, { id: "doc", subject: "Taxi",
        text: "See attached." }));
      const rows = await w.items();
      const res = rows.find((x: { kind: string }) =>
        x.kind === "resignation-mail");
      const doc = rows.find((x: { kind: string }) => x.kind === "document");
      const d = await act(w, res.id, "dismiss", { reason: "other" });
      expect(d.body.status).toBe("dismissed");
      expect((await audits(w)).map((e) => e.action))
        .toContain("inbound.resignation-declined");
      const o = await act(w, doc.id, "open-resignation",
        { noticeGivenDate: "2026-12-01" });
      expect(o.status).toBe(400);
      expect((await get(w, doc.id)).body.resignation).toBeNull();
    });
});
