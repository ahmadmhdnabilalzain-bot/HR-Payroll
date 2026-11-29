// @vitest-environment node
import { describe, expect, it } from "vitest";
import { canAttach, canOpen, canSignOff, seesAmounts, type Seat }
  from "../../src/docread/access";
import { feeKindOf, findFine, findRow, proFees } from "../../src/docread/apply";
import { checkMoney, classMismatch, findings }
  from "../../src/docread/checks";
import {
  DOCREAD_INITIAL, prepareRefusal, reduceDocread, type Draft, type Reading,
} from "../../src/docread/docread-state";
import { blocks, duplicateOf } from "../../src/docread/duplicate";
import { isoDate } from "../../src/docread/fields";
import { maskAmounts, shown } from "../../src/docread/mask";
import { fivePercent, parseFils, showFils } from "../../src/docread/money";
import { GATE_OFF, parseReadResult, readerFor, serviceAllowed,
  DemoDocumentReader } from "../../src/docread/reader";
import { demoSupplierCheck } from "../../src/docread/supplier";
import { toReview } from "../../src/docread/count";

const seat = (role: Seat["role"], grants: Seat["grants"] = [],
  readOnly = false): Seat => ({ role, grants, readOnly });

describe("money", () => {
  it("parses and shows fils exactly", () => {
    expect(parseFils("1,234.50")).toBe(123450n);
    expect(parseFils("45.5")).toBe(4550n);
    expect(parseFils("abc")).toBeNull();
    expect(showFils(123450n)).toBe("1,234.50");
    expect(showFils(5n)).toBe("0.05");
    expect(fivePercent(499000n)).toBe(24950n);
  });
});

describe("dates", () => {
  it("normalises printed dates and refuses impossible ones", () => {
    expect(isoDate("12 Nov 2026")).toBe("2026-11-12");
    expect(isoDate("12/11/2026")).toBe("2026-11-12");
    expect(isoDate("31 Feb 2026")).toBeNull();
  });
});

describe("arithmetic checks", () => {
  const lines = [{ description: "a", qty: "1", unit: "", amount: "100.00",
    region: null }, { description: "b", qty: "1", unit: "",
    amount: "50.00", region: null }];
  it("lines, sum and 5 percent are flags only", () => {
    expect(checkMoney({ lines, subtotal: "150.00", vat: "7.50",
      total: "157.50" })).toMatchObject({ linesMismatch: false,
      sumMismatch: false, vatNotFivePercent: false });
    expect(checkMoney({ lines, subtotal: "160.00", vat: "8.00",
      total: "168.00" }).linesMismatch).toBe(true);
    expect(checkMoney({ lines, subtotal: "150.00", vat: "7.50",
      total: "167.50" }).sumMismatch).toBe(true);
    const v = checkMoney({ lines, subtotal: "150.00", vat: "15.00",
      total: "165.00" });
    expect(v.vatNotFivePercent).toBe(true);
    // 3 fils of rounding room is not a flag.
    expect(checkMoney({ lines: [], subtotal: "150.00", vat: "7.53",
      total: "157.53" }).vatNotFivePercent).toBe(false);
  });
  it("findings never claim compliance", () => {
    const f = findings("invoice", { subtotal: "150.00", vat: "15.00",
      total: "165.00", trn: "123" }, lines);
    const text = f.map((x) => x.text).join(" ");
    expect(text).toMatch(/not 5 percent/);
    expect(text).not.toMatch(/compliant|approved|certified|guaranteed|lawful/i);
    expect(f.some((x) => x.id === "trn")).toBe(true);
    expect(f.some((x) => x.id === "missing-supplier")).toBe(true);
  });
  it("a class that does not fit the target is warned", () => {
    expect(classMismatch("fine", "invoice")).toMatch(/does not usually/);
    expect(classMismatch("payable", "invoice")).toBeNull();
    expect(classMismatch("payable", "unknown")).toBeNull();
  });
});

describe("duplicates", () => {
  const a = { id: "a", hash: "h1", live: true, values: { supplier:
    "Gulf Peak LLC", number: "GP-1", total: "100.00", issueDate:
    "2026-11-12" } };
  it("same file, same invoice, near match, none", () => {
    expect(duplicateOf({ ...a, id: "b" }, [a])?.level).toBe("same-file");
    expect(duplicateOf({ ...a, id: "b", hash: "h2", values: { ...a.values,
      supplier: "gulf peak llc." } }, [a])?.level).toBe("same-invoice");
    const near = duplicateOf({ ...a, id: "b", hash: "h2", values: {
      ...a.values, number: "GP-2", issueDate: "2026-11-20" } }, [a]);
    expect(near?.level).toBe("near");
    expect(blocks(near)).toBe(false);
    expect(duplicateOf({ ...a, id: "b", hash: "h2", values: { ...a.values,
      total: "101.00", number: "X" } }, [a])).toBeNull();
    expect(duplicateOf({ ...a, id: "b", hash: "h2" },
      [{ ...a, live: false }])).toBeNull();
  });
});

describe("masking by field type", () => {
  it("masks small amounts that the general mask misses", () => {
    expect(maskAmounts("Total 45.00 and AED 5.00 and 1,443.75")).not
      .toMatch(/45\.00|5\.00|1,443/);
    expect(shown("total", "45.00", false)).toBe("AED ••••••");
    expect(shown("total", "45.00", true)).toBe("45.00");
    expect(shown("number", "GP-1", false)).toBe("GP-1");
  });
  it("IT and hide-amounts see no figures", () => {
    expect(seesAmounts({ role: "it", hideAmounts: false })).toBe(false);
    expect(seesAmounts({ role: "hr", hideAmounts: true })).toBe(false);
    expect(seesAmounts({ role: "hr", hideAmounts: false })).toBe(true);
  });
});

describe("access", () => {
  it("who attaches", () => {
    expect(canAttach(seat("it"), "it-cost")).toBe(true);
    expect(canAttach(seat("it"), "payable")).toBe(false);
    expect(canAttach(seat("it"), "expense")).toBe(false);
    expect(canAttach(seat("employee"), "expense")).toBe(true);
    expect(canAttach(seat("employee"), "payable")).toBe(false);
    expect(canAttach(seat("employee", ["finance_officer"]), "payable"))
      .toBe(true);
    expect(canAttach(seat("hr", [], true), "payable")).toBe(false);
  });
  it("identity papers: the attacher, HR and the GM only", () => {
    expect(canOpen(seat("employee", ["finance_officer"]), "employee-doc",
      "emp-1", "emp-9")).toBe(false);
    expect(canOpen(seat("it"), "employee-doc", "emp-1", "emp-9")).toBe(false);
    expect(canOpen(seat("hr"), "employee-doc", "emp-1", "emp-9")).toBe(true);
    expect(canOpen(seat("employee"), "employee-doc", "emp-9", "emp-9"))
      .toBe(true);
  });
  it("who signs off", () => {
    expect(canSignOff(seat("gm"), "payable")).toBe(true);
    expect(canSignOff(seat("it"), "payable")).toBe(false);
    expect(canSignOff(seat("manager"), "employee-doc")).toBe(false);
    expect(canSignOff(seat("hr"), "employee-doc")).toBe(true);
    expect(canSignOff(seat("employee", ["finance_officer"]),
      "employee-doc")).toBe(false);
  });
});

const reading = (over: Partial<Reading> = {}): Reading => ({ id: "r1",
  bundleId: null, fileName: "a.pdf", mime: "application/pdf", size: 10,
  hash: "h", on: "2026-10-27", by: "emp-1", role: "hr", target: "payable",
  subject: null, result: { ok: true, docClass: "invoice", classBasis: "x",
    language: "en", pages: [], fields: [{ key: "supplier", value: "S",
      confidence: "sure", basis: "", source: "text-layer", region: null }],
    lines: [], notes: [] }, edits: {}, status: "review", reason: "",
  draftId: null, ...over });
const draft = (over: Partial<Draft> = {}): Draft => ({ id: "dd-r1",
  readingId: "r1", target: "payable", subject: null, values: {}, lines: [],
  state: "draft", by: "emp-1", role: "hr", on: "2026-10-27",
  decidedBy: null, decidedOn: null, reason: "", ref: null, ...over });
const host = (role: Seat["role"], grants: Seat["grants"] = []) => ({
  ...DOCREAD_INITIAL, role, seatGrants: grants as never, readOnly: false,
  readings: [reading({ status: "drafted", draftId: "dd-r1" })],
  drafts: [draft()] });

describe("the maker is not the checker (direct dispatch)", () => {
  const decide = (by: string) => ({ type: "docread-decide" as const,
    draftId: "dd-r1", verdict: "sign-off" as const, by,
    on: "2026-10-27", reason: "" });
  it("the person who attached cannot sign off", () => {
    const s = host("hr");
    expect(reduceDocread(s, decide("emp-1")).drafts[0]!.state)
      .toBe("draft");
  });
  it("another person with the right seat can", () => {
    const s = host("gm");
    const n = reduceDocread(s, decide("emp-2"));
    expect(n.drafts[0]!.state).toBe("signed-off");
    expect(n.drafts[0]!.decidedBy).toBe("emp-2");
  });
  it("the wrong seat cannot, whoever it is", () => {
    expect(reduceDocread(host("it"), decide("emp-2")).drafts[0]!.state)
      .toBe("draft");
    expect(reduceDocread(host("employee"), decide("emp-2")).drafts[0]!
      .state).toBe("draft");
  });
  it("a decision can be taken back", () => {
    const n = reduceDocread(host("gm"), decide("emp-2"));
    const u = reduceDocread(n, { type: "docread-undecide",
      draftId: "dd-r1" });
    expect(u.drafts[0]!.state).toBe("draft");
  });
});

describe("only the maker changes a reading", () => {
  const s = { ...DOCREAD_INITIAL, role: "hr" as const,
    seatGrants: [] as never, readOnly: false, readings: [reading()] };
  it("an edit, a retarget, a reason and a removal by another is ignored",
    () => {
      const e = reduceDocread(s, { type: "docread-edit", id: "r1",
        by: "emp-9", key: "total", value: "1.00" });
      expect(e.readings[0]!.edits).toEqual({});
      const t = reduceDocread(s, { type: "docread-target", id: "r1",
        by: "emp-9", target: "fine", subject: null });
      expect(t.readings[0]!.target).toBe("payable");
      const x = reduceDocread(s, { type: "docread-remove", id: "r1",
        by: "emp-9" });
      expect(x.readings[0]!.status).toBe("review");
      const ok = reduceDocread(s, { type: "docread-edit", id: "r1",
        by: "emp-1", key: "total", value: "1.00" });
      expect(ok.readings[0]!.edits).toEqual({ total: "1.00" });
    });
  it("a draft by another person, or for a target the seat may not "
    + "attach to, is refused", () => {
    const by = reduceDocread(s, { type: "docread-prepare",
      draft: draft({ by: "emp-9" }) });
    expect(by.drafts).toHaveLength(0);
    const it = { ...s, role: "it" as const };
    expect(reduceDocread(it, { type: "docread-prepare",
      draft: draft() }).drafts).toHaveLength(0);
  });
});

describe("prepare and remove", () => {
  const base = { ...DOCREAD_INITIAL, role: "hr" as const,
    seatGrants: [] as never, readOnly: false };
  it("a duplicate is blocked until a reason is given", () => {
    const first = reading({ id: "r0", status: "drafted" });
    const second = reading({ id: "r1" });
    const s = { ...base, readings: [first, second] };
    expect(prepareRefusal(s, second)).toMatch(/duplicate/);
    const n = reduceDocread(s, { type: "docread-prepare",
      draft: draft() });
    expect(n.drafts).toHaveLength(0);
    const ok = { ...s, readings: [first, { ...second, reason: "copy" }] };
    expect(reduceDocread(ok, { type: "docread-prepare",
      draft: draft() }).drafts).toHaveLength(1);
  });
  it("removing a reading drops its text and any open draft", () => {
    const s = host("hr");
    const n = reduceDocread(s, { type: "docread-remove", id: "r1",
      by: "emp-1" });
    expect(n.readings[0]!.status).toBe("removed");
    expect(n.readings[0]!.result.ok).toBe(false);
    expect(n.drafts).toHaveLength(0);
  });
  it("the count is mine to check plus drafts for me to sign", () => {
    const s = { ...host("gm"), readings: [reading({ by: "emp-2" })] };
    expect(toReview(s, "emp-2")).toBe(2);
    expect(toReview({ ...s, role: "gm" }, "emp-3")).toBe(1);
    expect(toReview({ ...s, role: "it" }, "emp-3")).toBe(0);
  });
});

describe("targets", () => {
  it("PRO fees by words, from the lines", () => {
    expect(feeKindOf("Immigration stamp at cost")).toBe("government");
    expect(feeKindOf("Courier")).toBe("typing");
    expect(feeKindOf("Processing fee")).toBe("service");
    const f = proFees([{ description: "Courier", qty: "1", unit: "",
      amount: "45.00", region: null }, { description: "Fee", qty: "1",
      unit: "", amount: "100.00", region: null }], "145.00");
    expect(f).toEqual({ government: 0n, service: 10000n, typing: 4500n });
  });
  it("fines match by notice number; papers by holder and kind", () => {
    expect(findFine([{ id: "f", number: "ADP-26-0041948" }],
      { noticeNumber: "adp-26-0041948" })?.id).toBe("f");
    expect(findFine([{ id: "f", number: "X" }], {})).toBeNull();
    const rows = [{ id: "r", kind: "residence-visa", holderName: "A B",
      employeeId: "e" }];
    expect(findRow(rows, { holder: "a b", docType: "Residence visa" })?.id)
      .toBe("r");
    expect(findRow(rows, { holder: "a b", docType: "Passport" })).toBeNull();
  });
});

describe("the port", () => {
  it("a service reader is never used for a demo or switched-off company",
    () => {
      expect(serviceAllowed(GATE_OFF, null)).not.toBe(true);
      const on = { tenantIsDemo: false, serviceOn: true, contractNoteId:
        "c-1", retentionDays: 30, allowIdentityDocuments: false };
      expect(serviceAllowed(on, "invoice")).toBe(true);
      expect(serviceAllowed({ ...on, retentionDays: null }, null))
        .not.toBe(true);
      expect(serviceAllowed({ ...on, contractNoteId: null }, null))
        .not.toBe(true);
      expect(serviceAllowed(on, "identity-document")).not.toBe(true);
      const demo = new DemoDocumentReader();
      const svc = { ...demo, kind: "service" as const };
      expect(readerFor(GATE_OFF, svc as never, demo)).toBe(demo);
    });
  it("an invalid answer from a reader is refused", () => {
    expect(parseReadResult(null).ok).toBe(false);
    expect(parseReadResult({ ok: true, docClass: "invoice", pages: [],
      fields: [{ key: "total", value: 5, confidence: "sure" }] }).ok)
      .toBe(false);
    const good = parseReadResult({ ok: true, docClass: "invoice",
      pages: [], fields: [{ key: "total", value: "1.00",
        confidence: "sure" }] });
    expect(good.ok && good.fields[0]!.source).toBe("ocr");
  });
  it("the supplier hook lists what to verify and checks only the shape",
    () => {
      const items = demoSupplierCheck.verify({ name: "A", trn: "123",
        address: "" });
      expect(items.map((i) => i.id)).toEqual(["name", "trn", "address",
        "risk"]);
      expect(items.find((i) => i.id === "trn")!.state).toBe("shape-off");
      expect(items.map((i) => i.note).join(" "))
        .not.toMatch(/complian|lawful/i);
    });
});
