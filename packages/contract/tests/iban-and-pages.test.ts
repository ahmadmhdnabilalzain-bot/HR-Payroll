import { describe, expect, it } from "vitest";
import {
  BankDetails,
  BankDetailsEntry,
  Company,
  EXCEPTION_CURSOR,
  ExceptionListQuery,
  Iban,
  IbanEntry,
  JOURNAL_CURSOR,
  JournalListQuery,
  JournalReadList,
  LEDGER_PAGE_MAX,
  ROUTES,
  WpsRouteUpdate,
  ibanChecksumOk,
} from "../src";

const ID = "00000000-0000-4000-8000-000000000001";
const GOOD = "AE070331234567890123456";
const BAD = "AE070331234567890123465";

describe("IBAN check digits", () => {
  it("a request IBAN needs the shape and the mod 97", () => {
    expect(IbanEntry.safeParse(GOOD).success).toBe(true);
    expect(IbanEntry.safeParse(BAD).success).toBe(false);
    expect(IbanEntry.safeParse("AE12").success).toBe(false);
    expect(IbanEntry.safeParse(GOOD.toLowerCase()).success).toBe(false);
  });
  it("a response IBAN keeps the shape only, so old values read back", () => {
    expect(Iban.safeParse(BAD).success).toBe(true);
    expect(BankDetails.safeParse({ routingCode: "803320101", iban: BAD })
      .success).toBe(true);
    expect(BankDetailsEntry.safeParse({ routingCode: "803320101",
      iban: BAD }).success).toBe(false);
  });
  it("the bank route takes the checked body, and says which field", () => {
    const r = ROUTES.find((x) => x.id === "putEmployeeBank")!;
    const bad = r.body!.safeParse({ routingCode: "803320101", iban: BAD });
    expect(bad.success).toBe(false);
    expect(bad.error!.issues[0]!.path).toEqual(["iban"]);
  });
  it("known vectors", () => {
    expect(ibanChecksumOk("GB82WEST12345698765432")).toBe(true);
    expect(ibanChecksumOk("AE460261234567890123456")).toBe(false);
    expect(ibanChecksumOk("")).toBe(false);
  });
});

describe("a list says when it is cut", () => {
  it("a journal page carries truncated and a cursor", () => {
    expect(JournalReadList.safeParse({ items: [] }).success).toBe(false);
    expect(JournalReadList.safeParse({ items: [], truncated: false,
      next: null }).success).toBe(true);
  });
  it("queries take a bounded limit and a shaped cursor", () => {
    const q = { entityId: ID };
    expect(JournalListQuery.safeParse({ ...q, limit: "5", after: "12" })
      .success).toBe(true);
    expect(JournalListQuery.safeParse({ ...q, limit: "0" }).success)
      .toBe(false);
    expect(JournalListQuery.safeParse({ ...q,
      limit: String(LEDGER_PAGE_MAX + 1) }).success).toBe(false);
    expect(JournalListQuery.safeParse({ ...q, after: "1; DROP" }).success)
      .toBe(false);
    expect(ExceptionListQuery.safeParse({ ...q, after: "x" }).success)
      .toBe(false);
    expect(JOURNAL_CURSOR.test("123")).toBe(true);
    expect(EXCEPTION_CURSOR.test(`2026-03-01T08:00:00.123456Z|${ID}`))
      .toBe(true);
  });
});

describe("the salary-file route choice", () => {
  it("a company says whether its route was chosen", () => {
    const c = { id: ID, name: "Co", nameAr: null, wpsRoute: "required",
      wps: { employerId: null, bankRoutingCode: null } };
    expect(Company.safeParse(c).success).toBe(false);
    expect(Company.safeParse({ ...c, wpsRouteState: "unset" }).success)
      .toBe(true);
  });
  it("the route is owner-only and needs MFA", () => {
    const r = ROUTES.find((x) => x.id === "setWpsRoute")!;
    expect(r).toMatchObject({ method: "PUT", path: "/v1/company/wps-route",
      roles: ["owner"], mfa: true, auth: "tenant" });
    expect(WpsRouteUpdate.safeParse({ route: "exempt" }).success)
      .toBe(false);
    expect(WpsRouteUpdate.safeParse({ route: "excluded" }).success)
      .toBe(true);
  });
});
