import { describe, expect, it } from "vitest";
import * as routesVat from "../src/routes-vat";
import * as tax from "../src/tax/index";
import { TAX_EXAMPLES } from "../src/tax/examples";

const TEXTS: Record<string, string> = {
  TAX_NOT_ADVICE: "Figures are worked from what your company entered " +
    "and from rules as read by the product team. This is not tax " +
    "advice and not a filing with the Federal Tax Authority. Check " +
    "every figure before you file.",
  VAT201_LAYOUT_NOTE: "Box layout follows the FTA VAT Returns User " +
    "Guide of August 2021 (V4.0). The current EmaraTax form may " +
    "differ. Check the boxes on EmaraTax before you file.",
  VAT_EXPORT_NOTE: "For your records and for typing figures into " +
    "EmaraTax by hand. No FTA upload format was found, so this product " +
    "does not send returns to the FTA.",
  TRN_FORMAT_NOTE: "TRN checked as 15 digits. This format is a product " +
    "assumption; no FTA rule for the format or a check digit was read.",
  DEC17_NOTE: "Conditions as read from FTA Decision No. 17 of 2026 " +
    "(unofficial English translation), in force from 1 October 2026. " +
    "Your company confirms each condition. The product does not decide " +
    "whether input tax may be deducted.",
  CT_NOTE: "Worksheet from accounting figures your company entered. " +
    "Not a corporate tax return. Each rate and relief shows how well " +
    "it is sourced.",
  EINVOICE_FIELD_NOTE: "Working field set. The UAE e-invoicing Data " +
    "Dictionary and its mandatory field list were not read; only " +
    "IBT-030 and BTAE-15 are named in the FTA FAQ. Your accredited " +
    "service provider checks every invoice.",
  EINVOICE_PROVIDER_NOTE: "Invoices are sent and received through " +
    "your accredited service provider. This product is not an " +
    "accredited service provider and does not report to the FTA.",
  FINE_EXPOSURE_NOTE: "Possible fines as read from Cabinet Decision " +
    "No. 106 of 2025 (search extract; entry into force not read). An " +
    "estimate, not an assessment.",
};

/** The Global Constraints' banned wording, with variants. */
const BANNED = [/compliant/, /fta[\s-]*approved/, /certified/,
  /submitted\s+to\s+(the\s+)?fta/, /filed\s+with\s+(the\s+)?fta/,
  /recoverable/, /claimable/, /recover(s|ed|ing)?\s+(the\s+)?input\s+tax/,
  /(?<![\d.])5\s*%|five\s+per\s*cent/, /(?<![\d.])9\s*%|nine\s+per\s*cent/,
  /tax\s+advice/];

function strings(v: unknown, out: string[] = [], seen = new Set()) {
  if (typeof v === "string") out.push(v);
  else if (v !== null && typeof v === "object" && !seen.has(v)) {
    seen.add(v);
    for (const x of Object.values(v)) strings(x, out, seen);
  }
  return out;
}

function hits(text: string): string[] {
  const lower = text.toLowerCase().split("not tax advice").join(" ");
  return BANNED.filter((re) => re.test(lower)).map(String);
}

describe("Plan 12 statements", () => {
  it("equal the plan's texts character for character", () => {
    const got = tax as unknown as Record<string, string>;
    for (const [name, text] of Object.entries(TEXTS)) {
      expect(got[name], name).toBe(text);
    }
  });
  it("planted words are caught by the scanner", () => {
    expect(hits("VAT is recoverable at 5%")).toHaveLength(2);
    expect(hits(TEXTS.TAX_NOT_ADVICE!)).toEqual([]);
  });
  it("no exported string or example has banned wording", () => {
    const all = strings([tax, routesVat, TAX_EXAMPLES]);
    expect(all.length).toBeGreaterThan(9);
    for (const s of all) expect(hits(s), s).toEqual([]);
  });
});
