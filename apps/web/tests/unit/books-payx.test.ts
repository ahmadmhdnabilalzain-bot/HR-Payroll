import { readFileSync } from "node:fs";
import { join } from "node:path";
import { payxAddLayoutSource } from "@payroll/engine";
import { describe, expect, it } from "vitest";
import { accountOf } from "../../src/ledger/accounts";
import { AREAS } from "../../src/books/payx/areas";
import { payxAudit } from "../../src/books/payx/audit";
import { layoutsAvailable, previewBatch } from "../../src/books/payx/files";
import { groupMinor, parseMinor } from "../../src/books/payx/fmt";
import { apOwed, apRoom, payxWorld } from "../../src/books/payx/model";
import { payxPostings } from "../../src/books/payx/postings";
import { whyNotPayx } from "../../src/books/payx/rules";
import type { PayxEvent } from "../../src/books/payx/events";
import { WORDS, say, type WordKey } from "../../src/books/payx/words";
import type { BooksDraftEvent, BooksEvent } from "../../src/books/types";

/** A log the way the reducer would build it, who and when included. */
function logOf(...steps: [PayxEvent, string?][]): BooksEvent[] {
  return steps.map(([e, by], i) => ({ ...e, seq: i + 1, by: by ?? "ann",
    on: `2026-11-${String(10 + i).padStart(2, "0")}` }) as BooksEvent);
}
const draft = (e: PayxEvent, by: string): BooksDraftEvent =>
  ({ ...e, by, on: "2026-11-30" }) as BooksDraftEvent;

const bill: PayxEvent = { kind: "payx-fx-bill", id: "fx-1",
  supplierId: "sup-1", supplierName: "Sample Cloud Ltd", number: "INV-77",
  issueDate: "2026-11-01", dueDate: "2026-12-01", currency: "USD",
  rate: 3_672_500, rateSource: "Company treasury sheet",
  rateDate: "2026-11-01", lines: [
    { id: "l1", description: "Licences", foreign: 123_457, vat: 22_667,
      account: "6120" },
    { id: "l2", description: "Support", foreign: 55_555, vat: 10_201,
      account: "6420" }] };
const sign = (id = "fx-1"): PayxEvent => ({ kind: "payx-fx-decide", id,
  verdict: "sign", reason: "" });
const pay = (id: string, foreign: number, rate: number): PayxEvent =>
  ({ kind: "payx-fx-pay", id, billId: "fx-1", foreign, rate,
    rateSource: "Bank advice", rateDate: "2026-11-20",
    paidOn: "2026-11-20" });
const apBase = { supplierName: "Test Supplies LLC", number: "INV-1",
  gross: 105_000, vat: 5_000, remaining: 105_000,
  accounts: [{ account: "6120", net: 60_000 },
    { account: "6420", net: 40_000 }] };
const credit = (id: string, amount: number, of: "ap" | "fx" = "ap")
  : PayxEvent => ({ kind: "payx-credit", id, of,
  billId: of === "ap" ? "bill-1" : "fx-1", number: `CN-${id}`,
  date: "2026-11-15", amount, reason: "Returned goods",
  base: of === "ap" ? apBase : null });
const csign = (id: string): PayxEvent => ({ kind: "payx-credit-decide", id,
  verdict: "sign", reason: "" });

describe("payx rules", () => {
  it("refuses a bad rate, a missing source and the same person", () => {
    const bad = (rate: number, rateSource = "x") => whyNotPayx([],
      draft({ ...bill, rate, rateSource } as PayxEvent, "ann"));
    expect(bad(0)).toBe("bad-rate");
    expect(bad(PAYX_BIG)).toBe("bad-rate");
    expect(bad(3_672_500, " ")).toBe("no-rate-source");
    expect(bad(3_672_500)).toBeNull();
    const log = logOf([bill]);
    expect(whyNotPayx(log, draft(sign(), "ann"))).toBe("same-person");
    expect(whyNotPayx(log, draft(sign(), "ben"))).toBeNull();
    expect(whyNotPayx(log, draft(bill, "ben"))).toBe("dup-id");
    expect(whyNotPayx(log, draft({ ...bill, id: "fx-2" } as PayxEvent,
      "ben"))).toBe("dup-bill");
  });

  it("takes no payment or credit before the bill is signed off", () => {
    const log = logOf([bill]);
    expect(whyNotPayx(log, draft(pay("p1", 1, 3_672_500), "ann")))
      .toBe("not-signed");
    expect(whyNotPayx(log, draft(credit("c1", 1, "fx"), "ann")))
      .toBe("not-signed");
  });

  it("holds a credit note to what is left of the bill", () => {
    const log = logOf([credit("c1", 100_000)], [csign("c1"), "ben"]);
    expect(whyNotPayx([], draft(credit("c1", 105_001), "ann")))
      .toBe("over-remaining");
    expect(whyNotPayx([], draft(credit("c1", 105_000), "ann")))
      .toBeNull();
    // 100,000 is signed: only 5,000 is left, whatever the snapshot says.
    expect(whyNotPayx(log, draft(credit("c2", 5_001), "ann")))
      .toBe("over-remaining");
    expect(whyNotPayx(log, draft(credit("c2", 5_000), "ann"))).toBeNull();
    expect(whyNotPayx(logOf([bill], [sign(), "ben"]), draft(credit("c9",
      178_013, "fx"), "ann"))).toBeNull();
    expect(whyNotPayx(logOf([bill], [sign(), "ben"]), draft(credit("c9",
      179_013, "fx"), "ann"))).toBe("over-remaining");
  });

  it("needs a second person and a reason to decline", () => {
    const log = logOf([credit("c1", 1_000)]);
    expect(whyNotPayx(log, draft(csign("c1"), "ann"))).toBe("same-person");
    expect(whyNotPayx(log, draft({ kind: "payx-credit-decide", id: "c1",
      verdict: "decline", reason: " " }, "ben"))).toBe("no-reason");
    expect(whyNotPayx(log, draft(csign("zz"), "ben"))).toBe("no-credit");
  });
});
const PAYX_BIG = 1_000_000_000_000_000;

describe("payx owed", () => {
  it("is the bill less signed credit notes less what was paid", () => {
    const w0 = payxWorld(logOf([credit("c1", 20_000)]));
    expect(apOwed(w0, "bill-1", 105_000n, false)).toBe(105_000n);
    const w = payxWorld(logOf([credit("c1", 20_000)],
      [csign("c1"), "ben"], [credit("c2", 5_000)]));
    expect(apOwed(w, "bill-1", 105_000n, false)).toBe(85_000n);
    // The waiting note holds 5,000 of the room, not of what is owed.
    expect(apRoom(w, "bill-1", 105_000n, false)).toBe(80_000n);
    expect(apOwed(w, "bill-1", 105_000n, true)).toBe(-20_000n);
    expect(apRoom(w, "bill-1", 105_000n, true)).toBe(0n);
  });

  it("follows a foreign bill through a note and a payment", () => {
    const w = payxWorld(logOf([bill], [sign(), "ben"],
      [credit("c1", 50_000, "fx")], [csign("c1"), "ben"],
      [pay("p1", 100_000, 3_700_000), "ann"]));
    const b = w.fx[0]!;
    expect(b.owedForeign).toBe(123_457n + 55_555n - 50_000n - 100_000n);
    expect(b.state).toBe("signed");
    expect(w.exchange).toBe(b.pays[0]!.step!.difference);
  });
});

describe("payx postings", () => {
  const log = logOf([bill], [sign(), "ben"], [credit("c1", 50_000, "fx")],
    [csign("c1"), "ben"], [pay("p1", 100_000, 3_700_000), "ann"],
    [pay("p2", 28_012, 3_600_000), "ann"], [credit("a1", 21_000)],
    [csign("a1"), "ben"], [credit("a2", 3_000)]);
  const posts = payxPostings(log, "B");

  it("posts one balanced journal per event, once", () => {
    const ids = posts.map((p) => p.id);
    expect(ids).toEqual(["books:payx:fx-bill:fx-1",
      "books:payx:fx-pay:p1", "books:payx:fx-pay:p2",
      "books:payx:credit:c1", "books:payx:credit:a1"]);
    expect(new Set(ids).size).toBe(ids.length);
    for (const p of posts) {
      const d = p.lines.reduce((a, l) => a + l.debit, 0n);
      const c = p.lines.reduce((a, l) => a + l.credit, 0n);
      expect([p.id, d === c, d > 0n]).toEqual([p.id, true, true]);
      for (const l of p.lines) {
        expect([l.account, accountOf(l.account) !== undefined])
          .toEqual([l.account, true]);
      }
    }
    // The same log read again gives the same journals (nothing doubles).
    expect(payxPostings([...log], "B")).toEqual(posts);
  });

  it("dates each journal by its step and waits for sign-off", () => {
    expect(posts[0]?.date).toBe("2026-11-11");
    expect(posts[1]?.date).toBe("2026-11-20");
    expect(payxPostings(logOf([bill]), "B")).toEqual([]);
    expect(payxPostings(logOf([bill], [{ kind: "payx-fx-decide",
      id: "fx-1", verdict: "decline", reason: "Wrong rate" }, "ben"]), "B"))
      .toEqual([]);
    expect(payxPostings(logOf([credit("a2", 3_000)]), "B")).toEqual([]);
  });

  it("posts a loss to 6990 as a debit and a gain as a credit", () => {
    const at = (p: (typeof posts)[number] | undefined) =>
      p?.lines.find((l) => l.account === "6990");
    expect(at(posts[1])?.debit ?? 0n).toBeGreaterThan(0n);
    expect(at(posts[2])?.credit ?? 0n).toBeGreaterThan(0n);
    // Cash is the mode's own account.
    expect(posts[1]?.lines.some((l) => l.account === "1010")).toBe(true);
    expect(payxPostings(log, "S")[1]?.lines
      .some((l) => l.account === "1095")).toBe(true);
  });

  it("takes the VAT back pro rata on a credit note", () => {
    const a1 = posts[4]!;
    const vat = a1.lines.find((l) => l.account === "1415");
    expect(vat?.credit).toBe(1_000n);
    expect(a1.lines.find((l) => l.account === "2010")?.debit)
      .toBe(21_000n);
  });
});

describe("payx file layouts", () => {
  it("offers the demo layout when no registry exists", () => {
    expect(layoutsAvailable().map((l) => [l.id, l.label])).toEqual([
      ["demo-csv", "Demo layout (comma separated)"]]);
  });

  it("puts a registry's layout first and drops it when it goes", () => {
    const off = payxAddLayoutSource(() => [{ id: "fict-a",
      label: "Fictional layout A",
      build: () => ({ fileName: "a.txt", text: "a" }) }]);
    expect(layoutsAvailable().map((l) => l.id))
      .toEqual(["fict-a", "demo-csv"]);
    off();
    expect(layoutsAvailable().map((l) => l.id)).toEqual(["demo-csv"]);
  });

  it("cuts the IBAN in a preview but not in the file", () => {
    const batch = { ref: "PB-0001", date: "2026-11-30", lines: [{
      supplierName: "Test Supplies LLC", iban: "AE070331234567890123456",
      bankName: "Sample Bank", amount: 125_050n, reference: "INV-1" }] };
    const demo = layoutsAvailable()[0]!;
    expect(demo.build(batch).text).toContain("AE070331234567890123456");
    expect(demo.build(previewBatch(batch)).text)
      .not.toContain("AE070331234567890123456");
    expect(demo.build(batch).text).toContain("1250.50");
  });

  it("reads typed foreign amounts", () => {
    expect(parseMinor("1,250.5")).toBe(125_050n);
    expect(parseMinor("12.345")).toBeNull();
    expect(parseMinor("-1")).toBeNull();
    expect(groupMinor(123_456_789n)).toBe("1,234,567.89");
  });
});

describe("payx words, audit and areas", () => {
  const pairs = Object.entries(WORDS) as [WordKey, readonly [string,
    string]][];
  const holes = (t: string): string[] => [...t.matchAll(/\{(\w+)\}/g)]
    .map((m) => m[1] ?? "").sort();

  it("has English and Arabic for every key, with the same holes", () => {
    for (const [key, [en, ar]] of pairs) {
      expect([key, en.trim() === "", ar.trim() === ""])
        .toEqual([key, false, false]);
      expect([key, holes(ar)]).toEqual([key, holes(en)]);
      expect([key, /[؀-ۿ]/.test(ar)]).toEqual([key, true]);
    }
    expect(say("ar", "form.rate", { cur: "USD" })).toContain("USD");
  });

  it("every refusal code has words, and no claim is made", () => {
    const codes = ["dup-id", "no-supplier", "no-number", "bad-date",
      "bad-currency", "bad-rate", "not-positive", "too-large",
      "no-rate-source", "no-lines", "no-description", "bad-amount",
      "bad-account", "dup-bill", "no-bill", "decided", "same-person",
      "no-reason", "not-signed", "over-remaining", "no-base",
      "no-credit", "no-batch", "no-layout"];
    for (const c of codes) expect(`why.${c}` in WORDS).toBe(true);
    const all = pairs.map(([, [en]]) => en).join("\n");
    expect(all).not.toMatch(/\bapprov|certified|compliant|keka/i);
    expect(readFileSync(join(__dirname, "..", "..", "src", "books",
      "payx", "words.ts"), "utf8")).toMatch(/NEEDS NATIVE REVIEW/);
  });

  it("keeps IT out of the area and names no amount in the trail", () => {
    for (const a of AREAS) {
      expect([a.id, a.noIt, a.roles]).toEqual(["books.payables", true,
        ["hr", "gm"]]);
      expect(a.label.en !== "" && a.label.ar !== "").toBe(true);
    }
    const make = (action: string, _a: string, _s: unknown, t: string) =>
      ({ action, summary: t }) as never;
    for (const l of logOf([bill], [sign(), "ben"], [credit("c1", 1_000)],
      [pay("p1", 1, 3_672_500)], [{ kind: "payx-file", batchRef: "PB-1",
        layout: "demo-csv" }])) {
      const a = payxAudit(l as BooksDraftEvent, make as never, "Ann") as
        unknown as { summary: string } | null;
      expect(a).not.toBeNull();
      expect(a?.summary).not.toMatch(/\d{3}|AED \d/);
    }
  });
});
