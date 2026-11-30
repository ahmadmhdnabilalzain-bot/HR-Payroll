import { describe, expect, it } from "vitest";
import { makeDraft, textHash } from "../../src/assist/receipt/draft";
import { receiptDuplicate, strong }
  from "../../src/assist/receipt/duplicate";
import { check, formFrom } from "../../src/assist/receipt/form";
import { parseReceipt } from "../../src/assist/receipt/parse";
import { sampleById } from "../../src/assist/receipt/samples";
import { INITIAL, reduce, type DemoState } from "../../src/demo/state";

const text = sampleById("meal")!.text;
const parsed = parseReceipt(text);
const form = formFrom(parsed);
const base: DemoState = { ...INITIAL, role: "employee" };

const save = (s: DemoState, id: string, f = form): DemoState => {
  const made = makeDraft({ id, text, form: f, read: parsed,
    by: "emp-017", role: "employee", on: "2026-10-27" });
  const a = reduce(s, { type: "docread-add", readings: [made.reading] });
  return reduce(a, { type: "docread-prepare", draft: made.draft });
};

describe("the form", () => {
  it("is filled from the reading, amounts as text with separators", () => {
    expect(form).toMatchObject({ merchant: "Palm Terrace Kitchen",
      date: "2026-10-08", total: "144.90", vat: "6.90", currency: "AED",
      category: "Client meal" });
  });

  it("checks what stops a save", () => {
    expect(check(form).errors).toEqual([]);
    expect(check({ ...form, total: "" }).errors).toEqual(["total"]);
    expect(check({ ...form, date: "8 Oct" }).errors).toEqual(["date"]);
    expect(check({ ...form, vat: "200.00" }).errors).toEqual(["vat"]);
    expect(check({ ...form, merchant: " " }).errors).toEqual(["merchant"]);
    expect(check({ ...form, currency: "USD" }).errors)
      .toEqual(["currency"]);
    expect(check({ ...form, total: "12,50" }).total).toBe(1250n);
  });
});

describe("saving as a draft in the expense flow", () => {
  it("lands as an expense draft the claim form opens", () => {
    const s = save(base, "rc-1");
    expect(s.drafts).toHaveLength(1);
    expect(s.drafts[0]).toMatchObject({ target: "expense",
      state: "draft", by: "emp-017" });
    expect(s.drafts[0]?.values).toMatchObject({ supplier:
      "Palm Terrace Kitchen", issueDate: "2026-10-08", total: "144.90",
    vat: "6.90", docType: "Client meal", currency: "AED" });
    expect(s.readings[0]?.status).toBe("drafted");
  });

  it("marks each field found, guessed or missing", () => {
    const made = makeDraft({ id: "rc-1", text, form, read: parsed,
      by: "emp-017", role: "employee", on: "2026-10-27" });
    const r = made.reading.result;
    expect(r.ok && r.fields.find((f) => f.key === "supplier")?.confidence)
      .toBe("sure");
    expect(r.ok && r.fields.find((f) => f.key === "docType")?.confidence)
      .toBe("check");
  });

  it("only an employee or manager may attach it", () => {
    const made = makeDraft({ id: "rc-1", text, form, read: parsed,
      by: "emp-001", role: "hr", on: "2026-10-27" });
    const s = reduce({ ...INITIAL, role: "hr" }, { type: "docread-add",
      readings: [made.reading] });
    expect(reduce(s, { type: "docread-prepare", draft: made.draft })
      .drafts).toHaveLength(0);
  });
});

describe("duplicates", () => {
  it("none before anything was saved", () => {
    expect(receiptDuplicate(form, 14490n, textHash(text), base,
      "emp-017")).toBeNull();
  });

  it("the same text is the same file", () => {
    const s = save(base, "rc-1");
    const d = receiptDuplicate(form, 14490n, textHash(text), s, "emp-017");
    expect(d?.level).toBe("same-file");
    expect(strong(d)).toBe(true);
  });

  it("another text with the same merchant, date and total is strong", () => {
    const s = save(base, "rc-1");
    const d = receiptDuplicate(form, 14490n, textHash(text + " "), s,
      "emp-017");
    expect(d?.level).toBe("same");
    expect(d?.href).toBe("#/docread/r/rc-1");
  });

  it("the same merchant and total on another day is only near", () => {
    const s = save(base, "rc-1");
    const d = receiptDuplicate({ ...form, date: "2026-10-12" }, 14490n,
      textHash("x"), s, "emp-017");
    expect(d?.level).toBe("near");
    expect(strong(d)).toBe(false);
  });

  it("a removed reading no longer counts", () => {
    const s = reduce(save(base, "rc-1"), { type: "docread-unprepare",
      draftId: "rc-1-d" });
    const gone = reduce(s, { type: "docread-remove", id: "rc-1",
      by: "emp-017" });
    expect(receiptDuplicate(form, 14490n, textHash("y"), gone,
      "emp-017")).toBeNull();
  });
});
