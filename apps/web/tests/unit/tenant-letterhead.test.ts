import { createHash } from "node:crypto";
import { PACKS, resolvePack, type TenantConfig } from "@payroll/tenant";
import { afterEach, describe, expect, it } from "vitest";
import { buildDemoData } from "../../src/demo/data/adapter";
import { INITIAL, reduce, type DemoState, type Role }
  from "../../src/demo/state";
import { askById, chainFor, templatesOf, type AskRow }
  from "../../src/asks/model";
import type { LetterDoc } from "../../src/asks/parts";
import type { AskDraft } from "../../src/demo/asks-state";
import { personFor } from "../../src/demo/time-off";
import { createT } from "../../src/i18n/t";
import { csvOfSheets } from "../../src/lib/exportData";
import { spreadsheetXml } from "../../src/people/appraisal/exportRows";
import { toCsv } from "../../src/lib/csv";
import { toXlsx } from "../../src/lib/xlsx";
import { payslipPdf } from "../../src/people/payslip-pdf";
import { brandLogo } from "../../src/pdf/brandAssets";
import { buildPdfBytes } from "../../src/pdf/engine/layout";
import { letterDocPdf } from "../../src/pdf/letter";
import { LETTERHEAD } from "../../src/pdf/letterhead";
import { withViewer, type PdfDoc } from "../../src/pdf";
import { DEMO_MARK, demoMark } from "../../src/tenant/demoMark";
import { setTenantConfig } from "../../src/tenant/tenant";
import { latin1, pdfText } from "../helpers/pdf-text";
import { unzip } from "../helpers/unzip";
import { DOCS } from "./tenant-letterhead.docs";

/**
 * The client letterhead (owner ruling 24u): El Nilein's name, details
 * and brand colour on the PDF only, the "Demo, sample data" mark on
 * every PDF, CSV and Excel file of a demo tenant, and the demo bank's
 * own PDFs unchanged to the byte.
 */
const use = (id: string): TenantConfig => {
  const r = resolvePack(PACKS[id]!);
  if (!r.ok) throw new Error(JSON.stringify(r.problems));
  setTenantConfig(r.config);
  return r.config;
};
afterEach(() => setTenantConfig(null));

const sha = (d: PdfDoc): string =>
  createHash("sha256").update(buildPdfBytes(d)).digest("hex");
const stream = (d: PdfDoc): string => latin1(buildPdfBytes(d));
const text = (d: PdfDoc): string => pdfText(buildPdfBytes(d)).join("\n");

/** Pinned at the commit before the client pack was added. */
const ZARQAN_BYTES = {
  report: "69814b5bda1bb78acbcf258a4bc36002820f7a37847c9c1eb8f1b8903de7db46",
  table: "1a1d85f122f9f4c3b57577da9674590b890d488b054f22e9012f9fb5c09eaf3f",
  letter: "1ddd03099e49517305f9653151b6b76b844a94603775d1e4845d5d3197487627",
} as const;

describe("the demo bank's PDFs are unchanged", () => {
  it("a report, a multi-page landscape table and a stamped letter " +
    "are the same bytes as before", () => {
    use("zarqan");
    for (const [k, h] of Object.entries(ZARQAN_BYTES)) {
      expect([k, sha(DOCS[k]!)]).toEqual([k, h]);
    }
  });

  it("holds no colour operator and no mark", () => {
    use("zarqan");
    for (const d of Object.values(DOCS)) {
      expect(stream(d)).not.toMatch(/\d (rg|RG)\b/);
      expect(text(d)).not.toContain(DEMO_MARK);
    }
    expect(demoMark()).toBeNull();
    expect(text(DOCS["letter"]!)).toContain("ZARQAN");
  });
});

describe("El Nilein's letterhead", () => {
  it("reads the pack: name, public details, wordmark, no logo yet", () => {
    use("elnilein");
    expect(LETTERHEAD.name).toBe("El Nilein Bank");
    expect(LETTERHEAD.address).toEqual(["Sultan Bin Nahyan Building",
      "Al Danah Zone 1", "Abu Dhabi", "Tel +971 2 626 9995"]);
    expect(LETTERHEAD.brand).not.toBeNull();
    expect(LETTERHEAD.logo).toBeNull();
    expect(brandLogo("elnilein-logo")).toBeNull();
    expect(brandLogo(null)).toBeNull();
    const out = text(DOCS["report"]!);
    for (const want of ["El Nilein Bank", "Sultan Bin Nahyan Building",
      "Al Danah Zone 1", "Tel +971 2 626 9995", "Human resources and " +
      "payroll"]) expect(out).toContain(want);
    // No image is drawn: the name is the wordmark.
    expect(stream(DOCS["report"]!)).not.toContain("/Subtype /Image");
  });

  it("draws the brand indigo inside the PDF only", () => {
    use("elnilein");
    const s = stream(DOCS["report"]!);
    expect(s).toContain("0.19 0.15 0.51 rg");
    expect(s).toContain("0.19 0.15 0.51 RG");
  });

  it("says 'Demo, sample data' in the head, the running head and " +
    "the foot of every page", () => {
    use("elnilein");
    expect(demoMark()).toBe(DEMO_MARK);
    const pages = pdfText(buildPdfBytes(DOCS["table"]!));
    expect(pages.length).toBeGreaterThan(2);
    for (const page of pages) {
      // The head (first page) or running head, and the foot.
      expect(page.split(DEMO_MARK).length - 1).toBeGreaterThanOrEqual(2);
    }
  });

  it("keeps the mark when amounts are hidden or the viewer is IT", () => {
    use("elnilein");
    for (const v of [{ hideAmounts: true, role: "hr" as const },
      { hideAmounts: false, role: "it" as const }]) {
      expect(text(withViewer(DOCS["report"]!, v))).toContain(DEMO_MARK);
    }
  });

  it("is not switched off by any document option or address", () => {
    use("elnilein");
    const doc = { ...DOCS["report"]!, demoMark: false,
      brand: null } as PdfDoc;
    expect(text(doc)).toContain(DEMO_MARK);
    // A pack that sets a brand colour or a logo slot is a demo tenant
    // whatever its flag says.
    const c = use("elnilein");
    setTenantConfig({ ...c, identity: { ...c.identity, letterhead: {
      ...c.identity.letterhead, demoMark: false } } });
    expect(demoMark()).toBe(DEMO_MARK);
    setTenantConfig({ ...c, identity: { ...c.identity, letterhead: {
      ...c.identity.letterhead, demoMark: false, brandColour: null,
      logoAssetId: null } } });
    expect(demoMark()).toBeNull();
  });

  it("the stamp says demo, never a bank's name", () => {
    use("elnilein");
    const out = text(DOCS["letter"]!);
    expect(out).toContain("SAMPLE DATA");
    expect(out).not.toMatch(/ZARQAN|NILEIN/);
  });
});

describe("the stamp of the other tenants", () => {
  it("reads the tenant's own name, set small enough for the ring", () => {
    for (const [id, top, bottom] of [["najma", "NAJMA", "DEMO INSURANCE"],
      ["mirsal", "MIRSAL", "DEMO CONTRACTING"]] as const) {
      use(id);
      const out = text(DOCS["letter"]!);
      expect(out).toContain(top);
      expect(out).toContain(bottom);
      expect(out).not.toContain("ZARQAN");
      // The long line is set below 8 points; the demo bank's stays at 8.
      expect(stream(DOCS["letter"]!)).toMatch(/\/F2 [4-7](\.\d+)? Tf/);
    }
  });
});

describe("the mark on the other downloads", () => {
  const sheets = [{ name: "One", title: "Title", header: ["A", "B"],
    rows: [["x", 1]] }];

  it("opens a demo tenant's CSV with the mark, once", () => {
    use("elnilein");
    for (const csv of [toCsv([["A", "B"], ["x", 1]]),
      csvOfSheets(sheets)]) {
      const lines = csv.replace(/^﻿/, "").split("\r\n");
      expect(lines[0]).toBe('"Demo, sample data"');
      expect(csv.split(DEMO_MARK).length - 1).toBe(1);
    }
  });

  it("opens a demo tenant's Excel sheet with the mark, header kept " +
    "and frozen", () => {
    use("elnilein");
    const files = unzip(toXlsx(sheets));
    const xml = files["xl/worksheets/sheet1.xml"]!;
    expect(xml).toContain(DEMO_MARK);
    expect(xml.indexOf(DEMO_MARK)).toBeLessThan(xml.indexOf("Title"));
    // Mark, title, blank row, header: the pane sits under row 4.
    expect(xml).toContain('ySplit="4"');
    expect(spreadsheetXml([["A"]], "S")).toContain(DEMO_MARK);
  });

  it("leaves the demo bank's CSV and Excel as they were", () => {
    use("zarqan");
    expect(toCsv([["A", "B"], ["x", 1]]))
      .toBe("﻿A,B\r\nx,1\r\n");
    const xml = unzip(toXlsx(sheets))["xl/worksheets/sheet1.xml"]!;
    expect(xml).not.toContain(DEMO_MARK);
    expect(xml).toContain('ySplit="3"');
    expect(spreadsheetXml([["A"]], "S")).not.toContain(DEMO_MARK);
  });
});

describe("El Nilein's documents carry no other tenant's name", () => {
  const as = (s: DemoState, role: Role): DemoState => ({ ...s, role });

  function signedLetter(d: ReturnType<typeof buildDemoData>): LetterDoc {
    let s = as(INITIAL, "employee");
    const t = templatesOf(d, s).find((x) =>
      x.id === "tpl-salary-certificate")!;
    const me = personFor(d, "employee");
    const ch = chainFor(d, s, t.signing, me);
    const draft: AskDraft = { templateId: t.id, name: t.name, body: t.body,
      letterhead: t.letterhead, showsPay: t.showsPay, type: t.signing,
      employeeId: me, choices: { purpose: "Tenancy contract",
        addressee: "To whom it may concern" },
      addressee: "To whom it may concern", chain: ch.steps,
      workingDays: ch.workingDays, sentOn: d.signing.asOf, by: me,
      role: "employee" };
    s = reduce(s, { type: "ask-new", draft });
    const id = s.catAsks[0]!.id;
    while (askById(s, id)!.progress.state === "waiting") {
      const c = askById(s, id)!.progress.current!;
      s = reduce(s, { type: "ask-mark", mark: { askId: id, order: c.order,
        verdict: "signed", by: c.personId, name: c.name, title: c.roleText,
        role: "hr", on: d.signing.asOf, comment: null } });
    }
    const a: AskRow = askById(s, id)!;
    return { name: a.name, body: a.body, letterhead: a.letterhead,
      showsPay: a.showsPay, employeeId: a.employeeId, choices: a.choices,
      addressee: a.addressee, reference: a.reference,
      on: a.progress.readyOn ?? a.sentOn, chain: a.chain,
      signed: a.progress.signed, draft: false };
  }

  it("a signed, stamped letter", () => {
    use("elnilein");
    const d = buildDemoData();
    const doc = letterDocPdf(d, "hr", signedLetter(d));
    const out = pdfText(buildPdfBytes(doc)).join("\n");
    expect(out).toContain("El Nilein Bank");
    expect(out).toContain(DEMO_MARK);
    expect(out).not.toMatch(/Zarqan|ZARQAN/i);
  });

  it("a payslip", () => {
    use("elnilein");
    const dd = buildDemoData();
    const e = dd.employees().find((x) => dd.people.payslip(x.id) !== null)!;
    const slip = dd.people.payslip(e.id)!;
    const doc = payslipPdf({ slip, name: "A Person", role: "Teller",
      number: "EB-0001", month: "October 2026", paidTo: "Account", lang: "en",
      t: createT("en") });
    const out = text(doc);
    expect(out).toContain(DEMO_MARK);
    expect(out).not.toMatch(/Zarqan|ZARQAN/i);
  });
});
