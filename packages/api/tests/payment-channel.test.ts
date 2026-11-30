import { beforeAll, describe, expect, it } from "vitest";
import {
  APRIL,
  as,
  MARCH,
  world,
  type World,
} from "./helpers/reimb-world";
import { postRun } from "./helpers/seed";

/**
 * The payment channel through the API (LEDGER 24cb): the setting, the
 * send of an issued file, the status read, one send per run with no
 * cancel, the 403 matrix of the four routes, and the rule that no
 * account number, secret or reference reaches the audit trail or the
 * logs.
 */
const WPS = { employerId: "0000000123456", bankRoutingCode: "802420101" };
const IBAN = /AE\d{6,}/;

describe("payment channel", () => {
  let w: World;
  const hr = () => w.s.hr;
  const owner = () => w.s.owner;
  const run = async (key: string, body: unknown, approve = true) => {
    const r = await postRun(w.ctx, hr(), w.s, key, body);
    expect(r.status, r.text).toBe(201);
    const id = r.body.id as string;
    if (approve) {
      const a = await as(w, w.o2, "POST", `/v1/pay-runs/${id}/approve`);
      expect(a.status, a.text).toBe(200);
    }
    return id;
  };
  const withFile = async (key: string, body: unknown) => {
    const id = await run(key, body);
    const f = await as(w, hr(), "POST", `/v1/pay-runs/${id}/sif`);
    expect(f.status, f.text).toBe(201);
    return { id, file: f.body };
  };
  const send = (id: string, who = hr(), body: unknown = {}) =>
    as(w, who, "POST", `/v1/pay-runs/${id}/payment`, body);

  beforeAll(async () => {
    w = await world("payment", undefined, "2026-08-01T08:00:00.000Z");
    await as(w, owner(), "PATCH", "/v1/company", { wps: WPS });
  }, 120_000);

  it("starts on the default: a file download, nothing sent", async () => {
    const g = await as(w, hr(), "GET", "/v1/payment-channel");
    expect(g.status).toBe(200);
    expect(g.body).toMatchObject({ configured: false, id: "file-download",
      name: "", rejectLines: [], fundsShort: false, simulated: false,
      referenceTyped: true,
      setAt: null });
  });

  describe("the 403 matrix", () => {
    const rows: [string, string, string, string[], string[]][] = [
      ["getPaymentChannel", "GET", "/v1/payment-channel",
        ["owner", "hr"], ["manager", "employee"]],
      ["putPaymentChannel", "PUT", "/v1/payment-channel",
        ["owner"], ["hr", "manager", "employee"]],
      ["submitPayment", "POST", "/v1/pay-runs/{id}/payment",
        ["owner", "hr"], ["manager", "employee"]],
      ["getPayment", "GET", "/v1/pay-runs/{id}/payment",
        ["owner", "hr"], ["manager", "employee"]],
    ];
    it.each(rows)("%s refuses who it must", async (_id, method, path,
      _ok, no) => {
      const who = { owner: owner(), hr: hr(), manager: w.s.manager,
        employee: w.s.employee } as const;
      const id = "00000000-0000-4000-8000-0000000000aa";
      const body = method === "GET" ? undefined
        : method === "PUT" ? { id: "file-download" } : {};
      for (const r of no) {
        const res = await as(w, who[r as keyof typeof who], method,
          path.replace("{id}", id), body);
        expect([r, res.status]).toEqual([r, 403]);
      }
    });
    it.each(rows)("%s answers who it may (never 403)", async (_id, method,
      path, ok) => {
      const who = { owner: owner(), hr: hr() } as const;
      const id = "00000000-0000-4000-8000-0000000000aa";
      const body = method === "GET" ? undefined
        : method === "PUT" ? { id: "file-download" } : {};
      for (const r of ok) {
        const res = await as(w, who[r as keyof typeof who], method,
          path.replace("{id}", id), body);
        expect([r, res.status === 403]).toEqual([r, false]);
      }
    });
  });

  describe("refusals before a send", () => {
    it("a run that is not approved is refused", async () => {
      const id = await run("draft-may", { period: { year: 2026, month: 5 },
        entries: [] }, false);
      const r = await send(id, hr(), { reference: "PORTAL-1" });
      expect([r.status, r.body.error.code])
        .toEqual([409, "RUN_NOT_APPROVED"]);
    });
    it("an approved run with no file is refused", async () => {
      const id = await run("nofile-apr", APRIL);
      const r = await send(id, hr(), { reference: "PORTAL-1" });
      expect([r.status, r.body.error.code])
        .toEqual([409, "PAYMENT_NO_FILE"]);
    });
    it("a status read before any send is a 404 naming the rule",
      async () => {
        const id = await run("unsent-jun", { period: { year: 2026,
          month: 6 }, entries: [] });
        const r = await as(w, hr(), "GET", `/v1/pay-runs/${id}/payment`);
        expect([r.status, r.body.error.code])
          .toEqual([404, "PAYMENT_NOT_SENT"]);
      });
    it("host to host cannot be chosen, and bad settings are named",
      async () => {
        const h = await as(w, owner(), "PUT", "/v1/payment-channel",
          { id: "host-to-host" });
        expect(h.status).toBe(400);
        const bad = await as(w, owner(), "PUT", "/v1/payment-channel",
          { id: "file-download", rejectLines: [1] });
        expect([bad.status, bad.body.error.detail?.field])
          .toEqual([400, "rejectLines"]);
      });
  });

  describe("file download: a person uploads and types the reference", () => {
    let id: string;
    let fileName: string;
    beforeAll(async () => {
      const r = await withFile("mar", MARCH);
      id = r.id;
      fileName = r.file.fileName;
    });
    it("needs the reference a person was given", async () => {
      const r = await send(id);
      expect([r.status, r.body.error.code, r.body.error.detail.field])
        .toEqual([400, "VALIDATION_FAILED", "reference"]);
    });
    it("records the send once", async () => {
      const r = await send(id, hr(), { reference: "PORTAL-1027" });
      expect(r.status, r.text).toBe(201);
      expect(r.body).toMatchObject({ payRunId: id, channel: "file-download",
        simulated: false, reference: "PORTAL-1027", state: "recorded",
        fileName });
      expect(r.body.fileHash).toMatch(/^[0-9a-f]{64}$/);
      expect(r.body.count).toBeGreaterThan(0);
    });
    it("refuses a second send, naming the first", async () => {
      const r = await send(id, owner(), { reference: "OTHER-2" });
      expect([r.status, r.body.error.code])
        .toEqual([409, "PAYMENT_ALREADY_SENT"]);
      expect(r.body.error.detail).toMatchObject({ channel: "file-download",
        file: fileName });
      expect(JSON.stringify(r.body)).not.toContain("PORTAL-1027");
    });
    it("reads the status: every line pending, the payer's side unseen",
      async () => {
        const r = await as(w, owner(), "GET", `/v1/pay-runs/${id}/payment`);
        expect(r.status).toBe(200);
        expect(r.body.final).toBe(false);
        expect(r.body.lines.length).toBe(r.body.count);
        expect(r.body.lines.every((l: { state: string }) =>
          l.state === "pending")).toBe(true);
      });
  });

  describe("the demo channel", () => {
    let id: string;
    beforeAll(async () => {
      const set = await as(w, owner(), "PUT", "/v1/payment-channel",
        { id: "sandbox", name: "Demo channel", rejectLines: [1] });
      expect(set.status, set.text).toBe(200);
      expect(set.body).toMatchObject({ configured: true, id: "sandbox",
        name: "Demo channel", rejectLines: [1], fundsShort: false,
        simulated: true,
        referenceTyped: false });
      id = (await withFile("may2", { period: { year: 2026, month: 7 },
        entries: [] })).id;
    });
    it("sends with a reference of its own and says it is simulated",
      async () => {
        const r = await send(id, hr(), { reference: "ignored" });
        expect(r.status, r.text).toBe(201);
        expect(r.body).toMatchObject({ channel: "sandbox", simulated: true,
          state: "accepted" });
        expect(r.body.reference).toMatch(/^SBX-[0-9A-F]{8}$/);
      });
    it("answers the status from its fixed rule, adding up to the total",
      async () => {
        const r = await as(w, hr(), "GET", `/v1/pay-runs/${id}/payment`);
        expect(r.status).toBe(200);
        expect(r.body.final).toBe(true);
        const states = r.body.lines.map((l: { state: string;
          reason: string }) => `${l.state}:${l.reason}`);
        expect(states[0]).toBe("rejected:demo-rule");
        expect(states.slice(1).every((x: string) => x === "paid:"))
          .toBe(true);
        const fils = (s: string) => BigInt(s.replace(".", ""));
        const sum = r.body.lines.reduce((a: bigint, l: { amount: string }) =>
          a + fils(l.amount), 0n);
        expect(sum).toBe(fils(r.body.total));
        // The same read answers the same twice.
        const again = await as(w, hr(), "GET", `/v1/pay-runs/${id}/payment`);
        expect(again.body.lines).toEqual(r.body.lines);
      });
    it("confirms funds by the demo rule and marks the answer", async () => {
      const r = await as(w, hr(), "GET", `/v1/pay-runs/${id}/payment`);
      expect(r.body).toMatchObject({ funds: "confirmed", simulated: true });
    });
    it("a later change of channel does not rewrite the send", async () => {
      await as(w, owner(), "PUT", "/v1/payment-channel",
        { id: "sandbox", rejectLines: [] });
      const r = await as(w, hr(), "GET", `/v1/pay-runs/${id}/payment`);
      expect(r.body.lines[0].state).toBe("rejected");
    });
  });

  describe("what is written down", () => {
    it("audits every setting, send and status read, with no secret",
      async () => {
        const rows = await w.ctx.deps.db.query<{ action: string;
          data: unknown }>(
          `SELECT action, data FROM audit_events WHERE action LIKE
           'payment%' ORDER BY seq`);
        const actions = rows.map((r) => r.action);
        expect(actions).toContain("payments.channel-set");
        expect(actions).toContain("payment.sent");
        expect(actions).toContain("payment.status-read");
        const text = JSON.stringify(rows);
        expect(text).not.toMatch(IBAN);
        expect(text).not.toContain("PORTAL-1027");
        expect(text).not.toMatch(/SBX-/);
        expect(text).not.toMatch(/Demo channel/);
      });
    it("puts no account number, reference or secret in the logs",
      async () => {
        const text = JSON.stringify(w.ctx.logs);
        expect(text).not.toMatch(IBAN);
        expect(text).not.toContain("PORTAL-1027");
        expect(text).not.toMatch(/SBX-[0-9A-F]{8}/);
      });
  });
});
