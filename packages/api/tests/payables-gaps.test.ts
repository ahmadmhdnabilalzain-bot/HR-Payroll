import { randomUUID } from "node:crypto";
import {
  FINANCE_DEFAULTS,
  type FinanceGrant,
  type FinanceSettings,
} from "@payroll/contract";
import { beforeAll, describe, expect, it } from "vitest";
import { withTenant } from "../src/db/tenant";
import { looksLikeXml } from "../src/files/xml-sniff";
import { applyFinanceSettings } from "../src/ledger/module";
import { assertSupplierIban } from "../src/payables/iban";
import {
  seedCompany,
  type Seeded,
  type SeedUser,
} from "./helpers/seed";
import { call, makeApp } from "./helpers/test-app";

const SETTINGS: FinanceSettings = { ...FINANCE_DEFAULTS.bank,
  entities: [{ code: "MAIN", name: "Main entity", nameAr: null,
    mode: "sub-ledger", fiscalYearStart: 1, vatTaxYearEnd: null,
    lockPolicy: "strict", glExportTarget: null,
    apportionmentMethod: null, extMap: {} }] };

const AT = "2026-03-01T08:00:00.000Z";
const GOOD = "AE070331234567890123456";
// Same shape, one digit changed: the check digits no longer fit.
const BAD = "AE070331234567890123457";
const HEX = "ab".repeat(32);
const b64 = (s: string) => Buffer.from(s, "utf8").toString("base64");

/**
 * Payables gaps over HTTP: ageing, the supplier threshold test, the
 * supplier IBAN check, field reviews, XML on uploaded files, and the
 * e-invoicing readiness switch.
 */
describe("payables gaps", () => {
  let ctx: Awaited<ReturnType<typeof makeApp>>;
  let s: Seeded;
  let entity: string;
  let alpha = "";
  let beta = "";
  const as = (u: SeedUser, method: string, path: string, body?: unknown) =>
    call(ctx.app, u.token, s.companyId, method, path, body);
  const q = (p: string, more = "") => `${p}?entityId=${entity}${more}`;
  const give = async (u: SeedUser, ...grants: FinanceGrant[]) => {
    for (const g of grants) {
      const id = randomUUID();
      await ctx.deps.db.query(
        `INSERT INTO finance_grants (id, company_id, entity_id, user_id,
           grant_name, expires_at, proposed_by, proposed_at)
         VALUES ($1, $2, $3, $4, $5, '2027-12-01T00:00:00Z', $6, $7)`,
        [id, s.companyId, entity, u.userId, g, randomUUID(), AT]);
      await ctx.deps.db.query(
        `UPDATE finance_grants SET status = 'active', decided_by = $2,
           decided_at = $3, step_up_checked = true WHERE id = $1`,
        [id, randomUUID(), AT]);
    }
  };
  const supplier = async (name: string) => {
    const r = await as(s.hr, "POST", "/v1/payables/suppliers", {
      entityId: entity, name, kind: "company" });
    expect(r.status, r.text).toBe(201);
    return r.body.id as string;
  };
  /** A bill written straight in its end state (the guard is lifted). */
  const seedBill = async (o: { supplier: string; gross: number;
    due: string | null; issue?: string; kind?: string; status?: string;
    booked?: string }) => {
    const id = randomUUID();
    const status = o.status ?? "booked";
    await ctx.deps.db.exec("ALTER TABLE bills DISABLE TRIGGER bills_guard");
    try {
      await ctx.deps.db.query(
        `INSERT INTO bills (id, company_id, entity_id, supplier_id, kind,
           status, number, issue_date, due_date, currency, net_total,
           vat_total, gross_total, content_hash, submitted_by, decided_by,
           booked_at, created_by, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'AED', $10, 0, $10,
           $11, $12, $13, $14, $15, $16)`,
        [id, s.companyId, entity, o.supplier, o.kind ?? "bill", status,
          id.slice(0, 8), o.issue ?? "2026-11-01", o.due, o.gross * 100,
          status === "draft" ? null : HEX,
          status === "draft" ? null : s.hr.userId,
          status === "booked" ? s.manager.userId : null,
          status === "booked" ? (o.booked ?? "2026-11-01T08:00:00.000Z")
            : null, s.hr.userId, AT]);
    } finally {
      await ctx.deps.db.exec("ALTER TABLE bills ENABLE TRIGGER bills_guard");
    }
    return id;
  };

  beforeAll(async () => {
    ctx = await makeApp();
    s = await seedCompany(ctx, "pgaps");
    await withTenant(ctx.deps.db, { companyId: s.companyId,
      userId: s.owner.userId }, (tx) => applyFinanceSettings(tx,
      { companyId: s.companyId, userId: s.owner.userId, at: AT,
        newId: () => randomUUID() }, SETTINGS));
    const [e] = await ctx.deps.db.query<{ id: string }>(
      "SELECT id FROM ledger_entities WHERE company_id = $1",
      [s.companyId]);
    entity = e!.id;
    await give(s.hr, "prepare");
    await give(s.manager, "audit-read", "approve");
    await give(s.owner, "manage-rules", "prepare");
    alpha = await supplier("Alpha Trading LLC");
    beta = await supplier("Beta Services LLC");
  });

  describe("ageing", () => {
    const AS_OF = "2026-11-30";
    it("cuts booked bills by days past due and sums stored totals",
      async () => {
        await seedBill({ supplier: alpha, gross: 1000, due: "2026-12-10" });
        await seedBill({ supplier: alpha, gross: 2000, due: "2026-11-20" });
        await seedBill({ supplier: alpha, gross: 3000, due: "2026-10-01" });
        await seedBill({ supplier: alpha, gross: 4000, due: "2026-09-30" });
        await seedBill({ supplier: beta, gross: 5000, due: "2026-08-01" });
        await seedBill({ supplier: beta, gross: 600, due: null });
        await seedBill({ supplier: alpha, gross: 500, due: "2026-11-20",
          kind: "credit-note" });
        // Not owed: a draft, and a bill booked after the date.
        await seedBill({ supplier: alpha, gross: 9999, due: "2026-11-01",
          status: "draft" });
        await seedBill({ supplier: beta, gross: 7777, due: "2026-11-01",
          booked: "2026-12-05T08:00:00.000Z" });
        const r = await as(s.manager, "GET", q("/v1/payables/ageing",
          `&asOf=${AS_OF}`));
        expect(r.status, r.text).toBe(200);
        const by = (row: { buckets: { bucket: string;
          amount: string }[] }) => Object.fromEntries(row.buckets.map(
          (b) => [b.bucket, b.amount]));
        const [a, b] = r.body.rows;
        expect(a.supplierName).toBe("Alpha Trading LLC");
        expect(by(a)).toEqual({ "not-due": "1000.00", "1-30": "1500.00",
          "31-60": "3000.00", "61-90": "4000.00", "over-90": "0.00",
          "no-due-date": "0.00" });
        expect(a.total).toBe("9500.00");
        expect(by(b)).toMatchObject({ "over-90": "5000.00",
          "no-due-date": "600.00", "not-due": "0.00" });
        expect(r.body.total).toBe("15100.00");
        expect(r.body.totals.map((x: { bills: number }) => x.bills))
          .toEqual([1, 2, 1, 1, 1, 1]);
        expect(r.body.currency).toBe("AED");
        // The total is the sum of the row totals: nothing is recomputed.
        expect(r.body.rows.map((x: { total: string }) => x.total))
          .toEqual(["9500.00", "5600.00"]);
      });

    it("an earlier date leaves out what was booked later", async () => {
      const r = await as(s.manager, "GET", q("/v1/payables/ageing",
        "&asOf=2026-10-15"));
      expect(r.status).toBe(200);
      expect(r.body.rows).toEqual([]);
      expect(r.body.total).toBe("0.00");
    });

    it("needs a finance grant, and a real date", async () => {
      const r = await as(s.employee, "GET", q("/v1/payables/ageing",
        `&asOf=${AS_OF}`));
      expect(r.status).toBe(403);
      expect(r.body.error.code).toBe("GRANT_REQUIRED");
      const bad = await as(s.hr, "GET", q("/v1/payables/ageing",
        "&asOf=2026-13-40"));
      expect(bad.status).toBe(400);
      const other = await as(s.hr, "GET", `/v1/payables/ageing?entityId=${
        randomUUID()}&asOf=${AS_OF}`);
      expect(other.status).toBe(404);
    });
  });

  describe("supplier threshold test", () => {
    const AS_OF = "2026-11-30";
    it("is not computed until the company enters its figures",
      async () => {
        const r = await as(s.hr, "GET", q(
          "/v1/payables/supplier-threshold-test", `&asOf=${AS_OF}`));
        expect(r.status, r.text).toBe(200);
        expect(r.body).toMatchObject({ computed: false, rows: [] });
        expect(r.body.reason).toContain("window");
        const set = await as(s.hr, "GET", q(
          "/v1/payables/threshold-settings"));
        expect(set.body).toMatchObject({ windowMonths: null,
          bankLetter: null, highTotal: null, smallInvoice: null,
          version: 0 });
      });

    it("the figures are set by manage-rules only, and audited",
      async () => {
        const body = { entityId: entity, windowMonths: 12,
          bankLetter: "10000.00", highTotal: "6000.00",
          smallInvoice: "100.00" };
        const no = await as(s.hr, "PUT", "/v1/payables/threshold-settings",
          body);
        expect(no.status).toBe(403);
        expect(no.body.error.code).toBe("GRANT_REQUIRED");
        const ok = await as(s.owner, "PUT",
          "/v1/payables/threshold-settings", body);
        expect(ok.status, ok.text).toBe(200);
        expect(ok.body).toMatchObject({ windowMonths: 12,
          bankLetter: "10000.00", version: 1 });
        const again = await as(s.owner, "PUT",
          "/v1/payables/threshold-settings", { ...body, windowMonths: 6 });
        expect(again.body).toMatchObject({ windowMonths: 6, version: 2 });
        await as(s.owner, "PUT", "/v1/payables/threshold-settings", body);
        const [a] = await ctx.deps.db.query<{ n: number }>(
          `SELECT count(*)::int AS n FROM audit_events WHERE company_id = $1
             AND action = 'payables.thresholds-set'`, [s.companyId]);
        expect(a!.n).toBe(3);
      });

    it("flags a supplier whose rolling total passes a figure", async () => {
      // Alpha: 1000 + 2000 + 3000 + 4000 - 500 = 9500 (below 10,000);
      // Beta: 5000 + 600 = 5600. One old bill is outside the window.
      await seedBill({ supplier: beta, gross: 3000, due: "2025-01-01",
        issue: "2025-01-01", booked: "2025-01-02T08:00:00.000Z" });
      await seedBill({ supplier: alpha, gross: 600, due: "2026-12-20",
        issue: "2026-11-10" });
      const r = await as(s.hr, "GET", q(
        "/v1/payables/supplier-threshold-test", `&asOf=${AS_OF}`));
      expect(r.status, r.text).toBe(200);
      expect(r.body.computed).toBe(true);
      const row = (n: string) => r.body.rows.find((x: {
        supplierName: string }) => x.supplierName.startsWith(n));
      // Alpha is 10,100.00: strictly above 10,000 and above 6,000.
      expect(row("Alpha")).toMatchObject({ total: "10100.00",
        bankLetterOnFile: false,
        flags: ["bank-letter-needed", "high-total"] });
      // Beta is 5,600.00 inside the window: no flag.
      expect(row("Beta")).toMatchObject({ total: "5600.00", flags: [] });
      expect(r.body.note).toContain("none is built in");
    });

    it("a bank letter on file clears the bank-letter flag", async () => {
      const v = await as(s.hr, "POST",
        `/v1/payables/suppliers/${alpha}/verifications`, {
          outcome: "verified", method: "bank-letter" });
      expect(v.status, v.text).toBe(201);
      const r = await as(s.hr, "GET", q(
        "/v1/payables/supplier-threshold-test", "&asOf=2026-11-30"));
      const a = r.body.rows.find((x: { supplierName: string }) =>
        x.supplierName.startsWith("Alpha"));
      expect(a).toMatchObject({ bankLetterOnFile: true,
        flags: ["high-total"] });
    });

    it("equal to the figure is not above it", async () => {
      await as(s.owner, "PUT", "/v1/payables/threshold-settings", {
        entityId: entity, windowMonths: 12, bankLetter: "5600.00",
        highTotal: null, smallInvoice: null });
      const r = await as(s.hr, "GET", q(
        "/v1/payables/supplier-threshold-test", "&asOf=2026-11-30"));
      const b = r.body.rows.find((x: { supplierName: string }) =>
        x.supplierName.startsWith("Beta"));
      expect(b.flags).toEqual([]);
    });
  });

  describe("supplier IBAN entry", () => {
    it("a wrong check digit is a coded refusal that names no number",
      async () => {
        const bad = await as(s.hr, "POST",
          `/v1/payables/suppliers/${alpha}/bank-changes`, {
            bank: { kind: "ae-iban", iban: BAD }, reason: "New contract" });
        expect(bad.status).toBe(422);
        expect(bad.body.error.code).toBe("SUPPLIER_IBAN_INVALID");
        expect(bad.text).not.toContain(BAD);
        const ok = await as(s.hr, "POST",
          `/v1/payables/suppliers/${alpha}/bank-changes`, {
            bank: { kind: "ae-iban", iban: GOOD }, reason: "New contract" });
        expect(ok.status, ok.text).toBe(201);
      });

    it("the length and the mod 97 rules, apart", () => {
      expect(() => assertSupplierIban({ kind: "ae-iban", iban: GOOD }))
        .not.toThrow();
      expect(() => assertSupplierIban(null)).not.toThrow();
      expect(() => assertSupplierIban({ kind: "foreign", bic: "ABCDUS33",
        accountNumber: "123456789", bankCountry: "US" })).not.toThrow();
      expect(() => assertSupplierIban({ kind: "ae-iban", iban: BAD }))
        .toThrow(/mod 97/);
      expect(() => assertSupplierIban({ kind: "ae-iban",
        iban: GOOD.slice(0, 22) })).toThrow(/23 characters/);
    });
  });

  describe("field reviews", () => {
    let bill = "";
    it("a person marks a field; the latest mark is in force", async () => {
      bill = await seedBill({ supplier: beta, gross: 100, due: null,
        status: "draft" });
      const none = await as(s.employee, "PUT",
        `/v1/payables/bills/${bill}/reviews`, { fieldKey: "total",
          outcome: "confirmed" });
      expect(none.status).toBe(403);
      const fix = await as(s.hr, "PUT",
        `/v1/payables/bills/${bill}/reviews`, { fieldKey: "total",
          outcome: "needs-fix", note: "Check against the paper copy" });
      expect(fix.status, fix.text + JSON.stringify(ctx.logs.slice(-3)))
        .toBe(200);
      expect(fix.body.unconfirmed).toEqual(["total"]);
      const ok = await as(s.hr, "PUT",
        `/v1/payables/bills/${bill}/reviews`, { fieldKey: "total",
          outcome: "confirmed" });
      expect(ok.body.unconfirmed).toEqual([]);
      expect(ok.body.items).toEqual([expect.objectContaining({
        fieldKey: "total", outcome: "confirmed", note: null,
        reviewedBy: s.hr.userId })]);
      const list = await as(s.manager, "GET",
        `/v1/payables/bills/${bill}/reviews`);
      expect(list.status).toBe(200);
      expect(list.body.items).toHaveLength(1);
      const [n] = await ctx.deps.db.query<{ n: number }>(
        "SELECT count(*)::int AS n FROM bill_field_reviews " +
        "WHERE bill_id = $1", [bill]);
      expect(n!.n).toBe(2);
    });

    it("every mark is in the audit trail, with who and no text",
      async () => {
        const rows = await ctx.deps.db.query<{ data: Record<string,
          string>; actor_user_id: string }>(
          `SELECT data, actor_user_id FROM audit_events
           WHERE company_id = $1 AND action = 'payables.field-reviewed'
             AND entity_id = $2 ORDER BY seq`, [s.companyId, bill]);
        expect(rows.map((r) => r.data)).toEqual([
          { reviewField: "total", reviewOutcome: "needs-fix" },
          { reviewField: "total", reviewOutcome: "confirmed" }]);
        expect(rows[0]!.actor_user_id).toBe(s.hr.userId);
      });

    it("the database keeps marks append-only", async () => {
      await expect(ctx.deps.db.query(
        "UPDATE bill_field_reviews SET outcome = 'confirmed'"))
        .rejects.toThrow(/append-only/);
      await expect(ctx.deps.db.query(
        "DELETE FROM bill_field_reviews")).rejects.toThrow(/append-only/);
    });

    it("a decided bill takes no more marks; an unknown field is refused",
      async () => {
        const booked = await seedBill({ supplier: beta, gross: 100,
          due: null });
        const r = await as(s.hr, "PUT",
          `/v1/payables/bills/${booked}/reviews`, { fieldKey: "total",
            outcome: "confirmed" });
        expect(r.status).toBe(409);
        expect(r.body.error.code).toBe("FIELD_REVIEW_BILL_FINAL");
        const bad = await as(s.hr, "PUT",
          `/v1/payables/bills/${bill}/reviews`, { fieldKey: "colour",
            outcome: "confirmed" });
        expect(bad.status).toBe(400);
        const none = await as(s.hr, "GET",
          `/v1/payables/bills/${randomUUID()}/reviews`);
        expect(none.status).toBe(404);
      });
  });

  describe("XML on uploaded files", () => {
    const XML = `<?xml version="1.0" encoding="UTF-8"?>\n<Invoice>` +
      `<ID>1</ID></Invoice>`;
    const upload = (body: Record<string, unknown>) =>
      as(s.hr, "POST", "/v1/files", { name: "invoice.xml", ...body });

    it("is accepted for a payables upload and kept as XML", async () => {
      const r = await upload({ contentBase64: b64(XML),
        purpose: "payables" });
      expect(r.status, r.text).toBe(201);
      expect(r.body.mime).toBe("application/xml");
      expect(r.body.name).toBe("invoice.xml");
    });

    it("is refused without the purpose, and when it is not XML",
      async () => {
        const plain = await upload({ contentBase64: b64(XML) });
        expect(plain.status).toBe(415);
        for (const text of ["<html><body>x</body></html>",
          "<script>alert(1)</script>",
          `<?xml version="1.0"?><!DOCTYPE a [<!ENTITY x "y">]><a>&x;</a>`,
          `<?xml version="1.0"?><svg xmlns="http://www.w3.org/2000/svg"/>`,
          "plain text"]) {
          const r = await upload({ contentBase64: b64(text),
            purpose: "payables" });
          expect(r.status, text).toBe(415);
        }
      });

    it("the byte test: a mark and white space are fine, binary is not",
      () => {
        expect(looksLikeXml(Buffer.from("﻿ \n" + XML))).toBe(true);
        expect(looksLikeXml(Buffer.from([0x3c, 0x3f, 0xff, 0xfe])))
          .toBe(false);
        expect(looksLikeXml(Buffer.from(XML + "\u0000"))).toBe(false);
      });

    it("an XML file can be attached to a bill and to nothing else",
      async () => {
        const up = await upload({ contentBase64: b64(XML),
          purpose: "payables" });
        const { claimFile } = await import("../src/files/files");
        const fc = { tx: ctx.deps.db, deps: ctx.deps, onFailure: () => {},
          tenant: { companyId: s.companyId },
          user: { id: s.hr.userId } } as unknown as Parameters<
            typeof claimFile>[0];
        await expect(claimFile(fc, up.body.id,
          `employee-doc:${randomUUID()}`)).rejects.toMatchObject({
          code: "FILE_NOT_AVAILABLE" });
        const ok = await claimFile(fc, up.body.id,
          `bill:${randomUUID()}`);
        expect(ok.mime).toBe("application/xml");
      });
  });

  describe("e-invoicing readiness", () => {
    it("reads as unset, with a flag that is only a flag", async () => {
      const r = await as(s.hr, "GET", q("/v1/einvoicing/readiness"));
      expect(r.status, r.text).toBe(200);
      expect(r.body).toMatchObject({ scope: "unset", revenue: null,
        providerAppointedOn: null, version: 0, updatedAt: null,
        flag: { status: "flag-only", label: "Flag only, not computed here",
          band: "unknown", appointBy: null, goLive: null } });
      expect(r.body.statement).toContain("says nothing about any authority");
    });

    it("is written by manage-rules, versioned and audited", async () => {
      const body = { entityId: entity, scope: "in", revenue: "5000000.00",
        providerAppointedOn: null, note: "Decided at the board" };
      const no = await as(s.hr, "PUT", "/v1/einvoicing/readiness", body);
      expect(no.status).toBe(403);
      const ok = await as(s.owner, "PUT", "/v1/einvoicing/readiness",
        body);
      expect(ok.status, ok.text).toBe(200);
      expect(ok.body).toMatchObject({ scope: "in", revenue: "5000000.00",
        note: "Decided at the board", version: 1 });
      const again = await as(s.owner, "PUT", "/v1/einvoicing/readiness",
        { ...body, scope: "out", providerAppointedOn: "2026-12-01" });
      expect(again.body).toMatchObject({ scope: "out", version: 2,
        providerAppointedOn: "2026-12-01" });
      const get = await as(s.manager, "GET", q("/v1/einvoicing/readiness"));
      expect(get.body.scope).toBe("out");
      const rows = await ctx.deps.db.query<{ data: { einvoiceScope: string
        } }>(`SELECT data FROM audit_events WHERE company_id = $1
          AND action = 'einvoicing.readiness-set' ORDER BY seq`,
      [s.companyId]);
      expect(rows.map((r) => r.data.einvoiceScope)).toEqual(["in", "out"]);
    });

    it("says nothing about acceptance, validity or compliance", async () => {
      const r = await as(s.hr, "GET", q("/v1/einvoicing/readiness"));
      expect(r.text).not.toMatch(/accepted|compliant|certified|valid\b/i);
    });

    it("another company's entity is not found", async () => {
      const r = await as(s.hr, "GET", `/v1/einvoicing/readiness?entityId=${
        randomUUID()}`);
      expect(r.status).toBe(404);
    });
  });
});
