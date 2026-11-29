import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  EngineError,
  FakeAspConnector,
  NO_DICTIONARY,
  NULL_CONNECTOR,
  NULL_MAPPER,
  SCOPE_LABEL,
  assertEditable,
  checkDocument,
  einvoicingDeadlines,
  fils,
  mapperFor,
  planCorrection,
  scopeFlag,
  type EInvoiceDictionary,
  type EInvoiceDocument,
  type OutboundEnvelope,
} from "../src";

const DOC: EInvoiceDocument = { dictionaryVersion: "none",
  fields: { a: "x", b: "" } };
const LOADED: EInvoiceDictionary = { version: "test-1", status: "loaded",
  fields: [{ key: "a", required: true }, { key: "b", required: true },
    { key: "c", required: false }] };

describe("e-invoice dictionary and mapper (slice F)", () => {
  it("with no dictionary a document is not validated, with the reason",
    () => {
      const r = checkDocument(NO_DICTIONARY, DOC);
      expect(r).toMatchObject({ status: "not-validated",
        reason: "NO_DICTIONARY" });
      expect(r.unverified.map((u) => u.code))
        .toEqual(["EINVOICE_FIELD_LIST_NOT_APPLIED"]);
    });

  it("a loaded dictionary only checks presence, and names keys only",
    () => {
      const r = checkDocument(LOADED, DOC);
      expect(r).toMatchObject({ status: "checked",
        dictionaryVersion: "test-1", missing: ["b"] });
      expect(JSON.stringify(r)).not.toContain('"x"');
    });

  it("the shipped mapper refuses to emit, whatever it is given", () => {
    expect(NULL_MAPPER.dictionaryVersion).toBe("none");
    expect(NULL_MAPPER.emit(DOC)).toEqual({ ok: false,
      code: "UNVALIDATED", dictionaryVersion: "none" });
    const loaded = mapperFor(LOADED);
    expect(loaded.emit({ dictionaryVersion: "test-1",
      fields: { a: "1", b: "2" } })).toEqual({ ok: false,
      code: "UNVALIDATED", dictionaryVersion: "test-1" });
  });

  it("an issued document is corrected by a credit note, never edited",
    () => {
      expect(planCorrection("draft")).toEqual({ action: "edit" });
      expect(planCorrection("issued")).toEqual({ action: "credit-note" });
      expect(() => assertEditable("draft")).not.toThrow();
      try {
        assertEditable("issued");
        throw new Error("no refusal");
      } catch (e) {
        expect(e).toBeInstanceOf(EngineError);
        expect((e as EngineError).code).toBe("EINVOICE_ISSUED_IMMUTABLE");
      }
    });
});

describe("e-invoice provider port (slice F)", () => {
  const env = (key: string): OutboundEnvelope => ({ idempotencyKey: key,
    sender: { scheme: "s", id: "1" }, receiver: { scheme: "s", id: "2" },
    document: DOC });

  it("the null connector sends nothing and fetches nothing", async () => {
    expect(await NULL_CONNECTOR.send(env("k"))).toEqual(
      { kind: "unavailable" });
    expect(await NULL_CONNECTOR.fetchInbound({ scheme: "s", id: "2" },
      null, 10)).toEqual({ messages: [], cursor: null });
  });

  it("the fake records a send once per key and pages the inbox",
    async () => {
      const f = new FakeAspConnector();
      const a = await f.send(env("k1"));
      const b = await f.send(env("k1"));
      const c = await f.send(env("k2"));
      expect(a).toEqual(b);
      expect(c).toMatchObject({ kind: "accepted", messageId: "fake-2" });
      expect(f.sent).toHaveLength(2);
      for (let i = 0; i < 5; i += 1) {
        f.inbox.push({ messageId: `m${i}`, receivedAt: "t", payload: i });
      }
      const p1 = await f.fetchInbound({ scheme: "s", id: "2" }, null, 3);
      expect(p1.messages.map((m) => m.messageId)).toEqual(["m0", "m1",
        "m2"]);
      const p2 = await f.fetchInbound({ scheme: "s", id: "2" }, p1.cursor,
        3);
      expect(p2.messages.map((m) => m.messageId)).toEqual(["m3", "m4"]);
      expect(p2.cursor).toBeNull();
    });
});

describe("e-invoice scope flag (slice F)", () => {
  const asOf = "2026-11-29";

  it("carries the pack's band and dates under the flag-only label", () => {
    for (const revenue of [fils(0n), fils(10n ** 15n)]) {
      const flag = scopeFlag(revenue, asOf);
      const d = einvoicingDeadlines(revenue, asOf).value;
      expect(flag).toEqual({ status: "flag-only", label: SCOPE_LABEL,
        band: d.band, appointBy: d.appointBy, goLive: d.goLive, asOf });
      expect(flag.appointBy).not.toBeNull();
      expect(flag.goLive).not.toBeNull();
    }
    expect(SCOPE_LABEL).toBe("Flag only, not computed here");
  });

  it("an unknown revenue gives an unknown band and no dates", () => {
    expect(scopeFlag(null, asOf)).toMatchObject({ band: "unknown",
      appointBy: null, goLive: null });
  });

  it("the two bands differ, and the dates do not move with asOf", () => {
    const small = scopeFlag(fils(0n), asOf);
    const large = scopeFlag(fils(10n ** 15n), asOf);
    expect(small.band).toBe("small");
    expect(large.band).toBe("large");
    expect(scopeFlag(fils(0n), "2026-12-31").appointBy)
      .toBe(small.appointBy);
  });
});

/**
 * Isolation of what was NOT FOUND (spec 3.16): the slice's own files
 * hold no field list, no participant scheme or endpoint, no fine, no
 * clock read and no claim of validity.
 */
describe("slice F source scan", () => {
  const dir = join(import.meta.dirname, "..", "src", "ledger");
  const files = ["einvoice-dictionary.ts", "einvoice-ports.ts",
    "einvoice-scope.ts"];
  const src = files.map((f) => [f, readFileSync(join(dir, f), "utf8")] as
    const);

  it("scans the three files", () => {
    expect(src.every(([, t]) => t.length > 500)).toBe(true);
  });
  it("no scheme, endpoint or element list is written in code", () => {
    for (const [f, t] of src) {
      expect(t, f).not.toMatch(/\b(0235|9900000098|9900000099)\b/);
      expect(t, f).not.toMatch(/\b(TaxAmount|InvoiceTypeCode|PINT)\b/);
    }
  });
  it("no clock read, no fine, no claim of validity", () => {
    for (const [f, t] of src) {
      const code = t.replace(/\/\*[\s\S]*?\*\//g, "");
      expect(code, f).not.toMatch(/Date\.now|new Date\(|\.now\(\)/);
      expect(code, f).not.toMatch(/FineExposure|overdue|isDue/i);
      expect(t, f).not.toMatch(/\b(valid|compliant|lawful|approved)\b/i);
    }
  });
});
