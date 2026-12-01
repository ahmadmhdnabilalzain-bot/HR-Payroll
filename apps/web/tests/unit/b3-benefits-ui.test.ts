import { cleanup, render, screen } from "@testing-library/react";
import { createElement, type FC, type ReactNode } from "react";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { parseHash } from "../../src/demo/route";
import { DemoProvider, type Role } from "../../src/demo/state";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { mayOpen } from "../../src/nav/registry";
import { GRANTS, type Seat } from "../../src/nav/seats";
import { Outside } from "../../src/shell/Outside";
import {
  benefitReport,
  checkItem,
  isDate,
  type CatalogueEntry,
} from "../../src/benefits/catalogue";
import {
  isEligible,
  requestBenefit,
  decide,
  type BenefitRecord,
} from "../../src/benefits/model";
import {
  BEN_INITIAL,
  reduceBen,
  type BenAction,
} from "../../src/benefits/state";
import { BEN_WORDS } from "../../src/benefits/words";
import { As, source } from "../helpers/show";

afterEach(() => cleanup());

const BAND: CatalogueEntry = {
  id: "bi-1", code: "bi-1", name: "Club membership",
  nameAr: "عضوية النادي", type: "leisure", frequency: "yearly",
  costFils: 360000, minGrade: 5, maxGrade: 9, startsOn: "2026-01-01",
  endsOn: null,
};
const PHONE: CatalogueEntry = {
  id: "bi-2", code: "bi-2", name: "Phone allowance", nameAr: "بدل الهاتف",
  type: "allowance", frequency: "monthly", costFils: 15000, minGrade: 1,
  maxGrade: 12, startsOn: "2026-01-01", endsOn: null,
};
const ITEMS = [BAND, PHONE];

/** A signed-off record for a line, on the given dates. */
function signed(item: CatalogueEntry, employeeId: string, start: string,
  end: string | null): BenefitRecord {
  const req = requestBenefit(item, { id: `r-${employeeId}-${item.code}`,
    employeeId, grade: 6, start, end, on: "2026-01-02" });
  return decide(req, "signed-off", "hr", "2026-01-03");
}

describe("benefits: eligibility is inclusive of the grade band", () => {
  it("includes both ends of the band and excludes the grades beside it",
    () => {
      expect(isEligible(BAND, 5)).toBe(true);
      expect(isEligible(BAND, 9)).toBe(true);
      expect(isEligible(BAND, 4)).toBe(false);
      expect(isEligible(BAND, 10)).toBe(false);
    });

  it("the reducer refuses a request from outside the band", () => {
    const s = reduceBen({ ...BEN_INITIAL, benItems: [BAND] },
      { type: "ben-request", itemId: "bi-1", benefitName: BAND.name,
        employeeId: "e1", personName: "Test", grade: 10, by: "hr",
        on: "2026-02-01" });
    expect(s.benRecords).toEqual([]);
  });
});

describe("benefits: dates decide what the company report counts", () => {
  it("a benefit that starts after the year adds nothing to that year",
    () => {
      const later = signed(PHONE, "e1", "2027-03-01", null);
      const grades = new Map([["e1", 6]]);
      const rep = benefitReport(ITEMS, [later], grades, 2026);
      const row = rep.rows.find((r) => r.code === "bi-2");
      expect(row?.costFils).toBe(0);
      expect(row?.signed).toBe(0);
      expect(rep.totalFils).toBe(0);
    });

  it("a benefit that ended before the year adds nothing to it", () => {
    const past = signed(PHONE, "e1", "2024-01-01", "2024-12-31");
    const rep = benefitReport(ITEMS, [past], new Map([["e1", 6]]), 2026);
    expect(rep.totalFils).toBe(0);
    expect(rep.rows.find((r) => r.code === "bi-2")?.signed).toBe(0);
  });

  it("a benefit inside the year is counted in full", () => {
    const now = signed(PHONE, "e1", "2026-03-01", "2026-06-30");
    const rep = benefitReport(ITEMS, [now], new Map([["e1", 6]]), 2026);
    expect(rep.rows.find((r) => r.code === "bi-2")?.costFils)
      .toBe(4 * 15000);
  });
});

describe("benefits: the company report total", () => {
  it("equals the sum of its rows, in whole fils", () => {
    const records = [signed(BAND, "e1", "2026-01-01", null),
      signed(PHONE, "e1", "2026-01-01", null),
      signed(PHONE, "e2", "2026-02-01", "2026-04-30")];
    const grades = new Map([["e1", 6], ["e2", 3]]);
    const rep = benefitReport(ITEMS, records, grades, 2026);
    const sum = rep.rows.reduce((a, r) => a + r.costFils, 0);
    expect(rep.totalFils).toBe(sum);
    for (const r of rep.rows) expect(Number.isInteger(r.costFils)).toBe(true);
    expect(Number.isInteger(rep.totalFils)).toBe(true);
    expect(rep.totalFils).toBe(360000 + 12 * 15000 + 3 * 15000);
  });
});

describe("benefits: catalogue lines are checked before they are kept", () => {
  it("refuses a band that is backwards, an end before the start, and a " +
    "fractional fils amount", () => {
    const base = { name: "X", nameAr: "س", type: "other" as const,
      frequency: "once" as const, costFils: 100, minGrade: 1, maxGrade: 2,
      startsOn: "2026-01-01", endsOn: null };
    expect(checkItem({ ...base, minGrade: 4, maxGrade: 2 })).toBe("grades");
    expect(checkItem({ ...base, startsOn: "2026-06-01",
      endsOn: "2026-05-01" })).toBe("dates");
    expect(checkItem({ ...base, costFils: 1.5 })).toBe("value");
    expect(checkItem(base)).toBeNull();
    expect(isDate("2026-13-01")).toBe(false);
  });

  it("a second live request for the same line is refused", () => {
    const start: BenAction[] = [
      { type: "ben-item-add", by: "hr", on: "2026-01-01", item: {
        name: "Phone allowance", nameAr: "بدل الهاتف", type: "allowance",
        frequency: "monthly", costFils: 15000, minGrade: 1, maxGrade: 12,
        startsOn: "2026-01-01", endsOn: null } },
    ];
    let s = BEN_INITIAL;
    for (const a of start) s = reduceBen(s, a);
    const req: BenAction = { type: "ben-request", itemId: "bi-1",
      benefitName: "Phone allowance", employeeId: "e1", personName: "A",
      grade: 4, by: "hr", on: "2026-02-01" };
    s = reduceBen(s, req);
    s = reduceBen(s, req);
    expect(s.benRecords).toHaveLength(1);
  });
});

describe("benefits: the record never imports pay code", () => {
  it("the model and every state file are free of pay imports", () => {
    for (const f of ["model.ts", "state.ts", "catalogue.ts", "audit.ts",
      "switch.ts"]) {
      const src = readFileSync(join(__dirname, "../../src/benefits", f),
        "utf8");
      expect([f, /from\s+["'][^"']*pay/.test(src)]).toEqual([f, false]);
    }
  });
});

/** The seats the shell knows: each base role, and each grant. */
const SEATS: { name: string; seat: Seat }[] = [
  ...(["hr", "gm", "it", "manager", "employee"] as Role[]).map((r) => ({
    name: r, seat: { role: r, grants: [] } as Seat,
  })),
  ...GRANTS.map((g) => ({ name: g.id, seat: {
    role: g.baseRole, grants: [g.id],
    ...(g.id === "chairman_readonly" ? { readOnly: true } : {}),
  } as Seat })),
];

const ROUTES = ["#/benefits/catalogue", "#/benefits/report"];

describe("benefits: a seat that may not open a page is refused by URL", () => {
  it("only HR and the General manager open the benefits routes", () => {
    for (const hash of ROUTES) {
      const route = parseHash(hash);
      for (const { name, seat } of SEATS) {
        const want = (seat.role === "hr" || seat.role === "gm") &&
          seat.readOnly !== true;
        expect([hash, name, mayOpen(seat, route)])
          .toEqual([hash, name, want]);
      }
    }
  });

  it("the IT seat gets the refusal page for each benefits route", () => {
    for (const hash of ROUTES) {
      location.hash = hash;
      // Typed loosely: the providers take the same props as JSX does.
      const demo = DemoProvider as unknown as FC<{ source: unknown;
        children?: ReactNode }>;
      const as = As as unknown as FC<{ role: Role;
        children?: ReactNode }>;
      const tree = createElement(LocaleProvider, null,
        createElement(demo, { source },
          createElement(as, { role: "it" }, createElement(Outside))));
      const { container, unmount } = render(tree);
      expect(screen.getByRole("heading", { level: 1 })).toBeTruthy();
      expect(container.querySelector(`a[href="${hash}"]`)).toBeNull();
      unmount();
      cleanup();
    }
    location.hash = "";
  });
});

describe("benefits: no raw money formatting outside Money", () => {
  it("the benefits pages and the person panel use only <Money>", () => {
    const banned = new RegExp("toFixed|toLocaleString|Intl\\.NumberFormat|" +
      "formatMoney|formatAed|formatSignedMoney|moneyParts");
    for (const f of ["Catalogue.tsx", "Report.tsx", "PersonBenefits.tsx",
      "BenefitsView.tsx", "amount.ts"]) {
      const src = readFileSync(join(__dirname, "../../src/benefits", f),
        "utf8");
      expect([f, banned.test(src)]).toEqual([f, false]);
    }
  });

  it("every Arabic and English word pair has the same placeholders", () => {
    for (const [key, pair] of Object.entries(BEN_WORDS)) {
      const ph = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join();
      expect([key, ph(pair.ar)]).toEqual([key, ph(pair.en)]);
    }
  });

  it("no word on these pages says the word the brief bans", () => {
    for (const pair of Object.values(BEN_WORDS)) {
      expect(pair.en.toLowerCase()).not.toContain("approv");
    }
  });
});
