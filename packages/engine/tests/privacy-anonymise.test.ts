import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { addDays } from "../src/dates";
import {
  PERSONAL_FIELDS,
  anonymisePerson,
  monthsAfterIso,
  pseudonymNumber,
  pseudonymOf,
  normalise,
  patternOf,
  scrub,
  secretsOf,
  type PersonRecord,
  type PersonalField,
} from "../src/privacy/anonymise";

const KEEP = { payMonths: 60, legalMonths: 60 };

const james = (): PersonRecord => ({
  id: "emp-042", number: "ZB-0042",
  personal: { name: "James Whitfield", nameAr: null,
    email: "james.whitfield@zarqan-demo.example", phone: "+971 50 123 4567",
    address: "Villa 12, Khalifa City", emiratesId: "784-1980-1234567-1",
    passport: "P1234567", iban: "AE070331234567890123456",
    photo: "photo-emp-042.jpg", notes: "Prefers mornings" },
  leftOn: "2026-10-15",
  pay: [{ id: "p-09", on: "2026-09-30", label: "Payslip September 2026",
    grossFils: "2500000", netFils: "2400000" },
  { id: "p-10", on: "2026-10-31", label: "Payslip October 2026",
    grossFils: "1250000", netFils: "1200000" }],
  legal: [{ id: "c-1", kind: "contract", on: "2020-01-01",
    title: "Employment contract, James Whitfield" }],
  health: [{ id: "h-1", on: "2026-03-01", text: "Sick note, 2 days" }],
  freeText: [{ id: "n-1", on: "2026-04-01",
    text: "Whitfield asked about parking" }],
  audit: [{ id: "a-1", at: "2026-10-15T09:00", action: "people.left",
    summary: "James Whitfield left on 15 Oct 2026." }],
  anonymisedAs: null,
});

const code = (c: string) => expect.objectContaining({ code: c });

describe("pseudonym", () => {
  it("is stable and comes from the staff number", () => {
    expect(pseudonymOf("ZB-0042")).toBe("Former employee 0042");
    expect(pseudonymNumber("ZB-123456")).toBe("3456");
    expect(pseudonymNumber("7")).toBe("0007");
    expect(pseudonymNumber("abc")).toBe(pseudonymNumber("abc"));
    expect(pseudonymNumber("abc")).toMatch(/^\d{4}$/);
  });
});

describe("monthsAfterIso", () => {
  it("clamps to the month end", () => {
    expect(monthsAfterIso("2026-01-31", 1)).toBe("2026-02-28");
    expect(monthsAfterIso("2026-10-15", 60)).toBe("2031-10-15");
    expect(monthsAfterIso("2026-10-15", 0)).toBe("2026-10-15");
  });
});

const with_ = (f: Partial<Record<PersonalField, string>>): PersonRecord =>
  ({ ...james(), personal: { ...james().personal, name: null,
    email: null, phone: null, address: null, emiratesId: null,
    passport: null, iban: null, photo: null, notes: null, ...f } });
const cut = (f: Partial<Record<PersonalField, string>>, t: string) =>
  scrub(t, patternOf(with_(f)), "X");

describe("scrub", () => {
  it("replaces every case of a secret", () => {
    expect(cut({ name: "James" }, "JAMES met james")).toBe("X met X");
    expect(cut({ notes: "a+b" }, "a+b (c)")).toBe("X (c)");
  });
  it("finds a phone in any spacing, with or without +971 or 0", () => {
    const f = { phone: "+971 50-123 4567" };
    expect(cut(f, "call 0501234567 now")).toBe("call X now");
    expect(cut(f, "call +971501234567")).toBe("call X");
    expect(cut(f, "call 00971 (50) 123.45.67")).toBe("call X");
    expect(cut({ phone: "0501234567" }, "on +971 50-123 4567."))
      .toBe("on X.");
  });
  it("reads full-width and Arabic-Indic digits", () => {
    const f = { phone: "0501234567" };
    expect(cut(f, "tel ０５０１２３４５６７")).toBe("tel X");
    expect(cut(f, "tel ٠٥٠١٢٣٤٥٦٧")).toBe("tel X");
    expect(normalise("Ｊａｍｅｓ")).toBe("James");
  });
  it("finds an IBAN or Emirates ID with spaces, dashes or case", () => {
    expect(cut({ iban: "AE070331234567890123456" },
      "iban ae07 0331 2345 6789 0123 456")).toBe("iban X");
    expect(cut({ emiratesId: "784198012345671" },
      "id 784-1980-1234567-1")).toBe("id X");
    expect(cut({ passport: "p1234567" }, "PP P 123 4567")).toBe("PP X");
  });
  it("takes the e-mail's local part and its parts", () => {
    const f = { email: "James.Whitfield@zarqan-demo.example" };
    expect(cut(f, "from james.whitfield and WHITFIELD"))
      .toBe("from X and X");
  });
  it("takes name words of three letters or more, longest first", () => {
    const s = secretsOf(james());
    expect(s[0]!.length).toBeGreaterThanOrEqual(s[1]!.length);
    expect(s).toContain("Whitfield");
    expect(s).toContain("James");
  });
});

describe("anonymisePerson", () => {
  it("empties every personal field and names the pseudonym", () => {
    const { record, report } = anonymisePerson(james(), KEEP, "2026-11-30");
    for (const f of PERSONAL_FIELDS) expect(record.personal[f]).toBeNull();
    expect(record.anonymisedAs).toBe("Former employee 0042");
    expect(report.pseudonym).toBe("Former employee 0042");
    expect(record.legal[0]!.title).toBe("contract, Former employee 0042");
    expect(record.pay[0]!.label).toBe("Pay 2026-09-30");
    expect(record.audit[0]!.summary)
      .toBe("Former employee 0042 left on 15 Oct 2026.");
    expect(record.health).toEqual([]);
    expect(record.freeText).toEqual([]);
  });

  it("keeps the pay figures and says until when", () => {
    const { record, report } = anonymisePerson(james(), KEEP, "2026-11-30");
    expect(record.pay.map((x) => x.netFils)).toEqual(["2400000",
      "1200000"]);
    expect(report.keptNetFils).toBe("3600000");
    expect(report.keptGrossFils).toBe("3750000");
    expect(report.payUntil).toBe("2031-10-15");
    const pay = report.lines.find((l) => l.what === "pay");
    expect(pay).toEqual({ what: "pay", handling: "keep",
      why: "pay-retention", until: "2031-10-15", count: 2 });
    expect(report.lines.find((l) => l.what === "photo")?.handling)
      .toBe("remove");
    expect(report.lines.find((l) => l.what === "audit")?.why)
      .toBe("audit-kept");
  });

  it("removes pay and legal records after the retention date", () => {
    const once = anonymisePerson(james(), KEEP, "2026-11-30").record;
    const later = anonymisePerson(once, KEEP, "2031-10-15");
    expect(later.record.pay).toEqual([]);
    expect(later.record.legal).toEqual([]);
    expect(later.record.audit).toHaveLength(1);
    expect(later.report.lines.find((l) => l.what === "pay")?.why)
      .toBe("past-retention");
    expect(later.report.keptNetFils).toBe("0");
  });

  it("starts the clock on the request day for someone still employed", () => {
    const p = { ...james(), leftOn: null };
    const { record, report } = anonymisePerson(p, KEEP, "2026-11-30");
    expect(report.retainFrom).toBe("2026-11-30");
    expect(record.leftOn).toBe("2026-11-30");
  });

  it("refuses bad input with stable codes", () => {
    expect(() => anonymisePerson(james(), KEEP, "30 Nov"))
      .toThrowError(code("PRIVACY_BAD_DATE"));
    expect(() => anonymisePerson(james(), { payMonths: -1,
      legalMonths: 1 }, "2026-11-30"))
      .toThrowError(code("PRIVACY_BAD_RETENTION"));
    expect(() => anonymisePerson({ ...james(), number: " " }, KEEP,
      "2026-11-30")).toThrowError(code("PRIVACY_NO_ID"));
  });
});

// ---- properties --------------------------------------------------------

/** Words that never appear in the pseudonym, labels or codes. */
const word = fc.stringMatching(/^Zq[a-z]{3,8}$/);
const digits = fc.stringMatching(/^9[0-9]{6,9}$/);
const iso = fc.integer({ min: 0, max: 3000 })
  .map((n) => addDays("2020-01-01", n));
const fils = fc.bigInt({ min: 0n, max: 10_000_000_00n }).map(String);

/** Full-width digits, as a phone keyboard may type them. */
const wide = (t: string): string => [...t].map((c) =>
  String.fromCharCode(c.charCodeAt(0) + 0xFEE0)).join("");
const spaced4 = (t: string): string => t.replace(/(.{4})/g, "$1 ").trim();

const person = fc.record({
  first: word, last: word, mail: word, phone: digits, eid: digits,
  passport: digits, iban: digits, street: word, note: word,
  number: fc.integer({ min: 1, max: 9999 }),
  leftOn: fc.option(iso, { nil: null }),
  pay: fc.array(fc.record({ g: fils, n: fils, on: iso }), { maxLength: 6 }),
  legal: fc.integer({ min: 0, max: 3 }),
  audit: fc.integer({ min: 0, max: 4 }),
}).map((g): PersonRecord => {
  const name = `${g.first} ${g.last}`;
  const personal: Record<PersonalField, string | null> = {
    name, nameAr: null, email: `${g.mail}@example.test`, phone: g.phone,
    address: `${g.street} Street`, emiratesId: g.eid, passport: g.passport,
    iban: `AE${g.iban}`, photo: `${g.first}.jpg`, notes: g.note };
  return { id: `emp-${g.number}`, number: `ZB-${g.number}`, personal,
    leftOn: g.leftOn,
    pay: g.pay.map((x, i) => ({ id: `p${i}`, on: x.on,
      label: `Payslip for ${name}`, grossFils: x.g, netFils: x.n })),
    legal: Array.from({ length: g.legal }, (_, i) => ({ id: `l${i}`,
      kind: "letter", on: "2024-01-01", title: `Letter to ${g.last}` })),
    health: [{ id: "h", on: "2024-01-01", text: `${g.first} sick` }],
    freeText: [{ id: "f", on: "2024-01-01", text: `${g.note} ${name}` }],
    audit: Array.from({ length: g.audit }, (_, i) => ({ id: `a${i}`,
      at: "2024-01-01T09:00", action: "people.edit",
      summary: `${g.first.toUpperCase()} changed ${personal.email}; ` +
        `call +971 ${g.phone.slice(0, 2)}-${g.phone.slice(2)}, ` +
        `id ${wide(g.eid)}, iban ae${spaced4(g.iban)}, ` +
        `${g.mail.toUpperCase()}` })),
    anonymisedAs: null };
});
const setting = fc.record({ payMonths: fc.integer({ min: 0, max: 240 }),
  legalMonths: fc.integer({ min: 0, max: 240 }) });

describe("anonymisePerson, properties", () => {
  it("no personal value survives anywhere in the record", () => {
    fc.assert(fc.property(person, setting, iso, (p, r, day) => {
      const text = JSON.stringify(anonymisePerson(p, r, day).record)
        .toLowerCase();
      for (const s of secretsOf(p)) {
        expect([s, text.includes(s.toLowerCase())]).toEqual([s, false]);
      }
    }));
  });

  it("no identifier survives in any spacing or digit form", () => {
    fc.assert(fc.property(person, setting, iso, (p, r, day) => {
      const bare = (t: string) => normalise(t).toLowerCase()
        .replace(/[^\p{L}\p{N}]/gu, "");
      for (const a of anonymisePerson(p, r, day).record.audit) {
        const t = bare(a.summary);
        for (const f of ["phone", "emiratesId", "passport", "iban"] as const) {
          const v = bare(p.personal[f]!);
          expect([f, t.includes(v)]).toEqual([f, false]);
        }
      }
    }));
  });

  it("kept pay totals equal the input inside the retention period", () => {
    fc.assert(fc.property(person, setting, (p, r) => {
      const from = p.leftOn ?? "2020-01-01";
      const day = from;
      const out = anonymisePerson({ ...p, leftOn: from },
        { ...r, payMonths: Math.max(1, r.payMonths) }, day);
      const total = (k: "grossFils" | "netFils") =>
        p.pay.reduce((a, x) => a + BigInt(x[k]), 0n).toString();
      expect(out.report.keptNetFils).toBe(total("netFils"));
      expect(out.report.keptGrossFils).toBe(total("grossFils"));
      expect(out.record.pay.map((x) => [x.id, x.grossFils, x.netFils]))
        .toEqual(p.pay.map((x) => [x.id, x.grossFils, x.netFils]));
    }));
  });

  it("is idempotent", () => {
    fc.assert(fc.property(person, setting, iso, (p, r, day) => {
      const once = anonymisePerson(p, r, day).record;
      expect(anonymisePerson(once, r, day).record).toEqual(once);
    }));
  });

  it("keeps every audit entry, whatever the day", () => {
    fc.assert(fc.property(person, setting, iso, (p, r, day) => {
      const out = anonymisePerson(p, r, day).record;
      expect(out.audit.map((a) => a.id)).toEqual(p.audit.map((a) => a.id));
    }));
  });

  it("does not change its input", () => {
    fc.assert(fc.property(person, setting, iso, (p, r, day) => {
      const before = JSON.stringify(p);
      anonymisePerson(p, r, day);
      expect(JSON.stringify(p)).toBe(before);
    }));
  });
});
