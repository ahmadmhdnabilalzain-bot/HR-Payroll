import { createHash } from "node:crypto";
import { PACKS, resolvePack } from "@payroll/tenant";
import { afterEach, describe, expect, it } from "vitest";
import { buildDemoData } from "../../src/demo/data/adapter";
import { buildRunSource } from "../../src/demo/data/run-detail";
import { createT } from "../../src/i18n/t";
import { payslipPdf } from "../../src/people/payslip-pdf";
import { reportPdf, withViewer, type PdfDoc } from "../../src/pdf";
import { buildPdfBytes } from "../../src/pdf/engine/layout";
import { BUILD, type Env } from "../../src/reports/defs";
import { setTenantConfig } from "../../src/tenant/tenant";
import { DOCS } from "./tenant-letterhead.docs";

/**
 * The English files, pinned to the byte (ledger 24bw). These hashes
 * were taken from the writer as it stood before any Arabic code was
 * added; the Arabic work may not move one of them. A change here is a
 * change to every English PDF and needs its own reason.
 */
const use = (id: string): void => {
  const r = resolvePack(PACKS[id]!);
  if (!r.ok) throw new Error(JSON.stringify(r.problems));
  setTenantConfig(r.config);
};
afterEach(() => setTenantConfig(null));

const sha = (d: PdfDoc): string =>
  createHash("sha256").update(buildPdfBytes(d)).digest("hex");

const t = createT("en");

function summary(): PdfDoc {
  const run = buildRunSource().at({});
  const env: Env = { d: run, data: buildDemoData(), lang: "en", t,
    approved: false };
  const table = BUILD.summary(env);
  return reportPdf({ title: t("reports.summaryTitle"),
    period: t("reports.summaryBlurb"), columns: table.columns,
    rows: table.rows, note: table.note });
}

function payslip(): PdfDoc {
  const dd = buildDemoData();
  const e = dd.employees().find((x) => dd.people.payslip(x.id) !== null)!;
  return payslipPdf({ slip: dd.people.payslip(e.id)!, name: "A Person",
    role: "Teller", number: "EB-0001", month: "October 2026",
    paidTo: "Account", lang: "en", t });
}

const FIXTURES: Record<string, () => PdfDoc> = {
  report: () => DOCS["report"]!,
  table: () => DOCS["table"]!,
  letter: () => DOCS["letter"]!,
  summary,
  summaryHidden: () => withViewer(summary(),
    { hideAmounts: true, role: "hr" }),
  summaryIt: () => withViewer(summary(), { hideAmounts: false,
    role: "it" }),
  payslip,
};

/** sha256 of buildPdfBytes, by tenant and fixture. */
export const ENGLISH_BYTES: Record<string, string> = {
  "zarqan/report":
    "69814b5bda1bb78acbcf258a4bc36002820f7a37847c9c1eb8f1b8903de7db46",
  "zarqan/table":
    "1a1d85f122f9f4c3b57577da9674590b890d488b054f22e9012f9fb5c09eaf3f",
  "zarqan/letter":
    "1ddd03099e49517305f9653151b6b76b844a94603775d1e4845d5d3197487627",
  "zarqan/summary":
    "8691cecb2b3f428da4ee71fe692a97f2e3d242c6e83511f88e82272c3b6040f3",
  "zarqan/summaryHidden":
    "e52cd2b3e3983c8aa5d5aed80831aeea3a89b5a85a4dbe11baa450ff4b7bf44b",
  "zarqan/summaryIt":
    "e52cd2b3e3983c8aa5d5aed80831aeea3a89b5a85a4dbe11baa450ff4b7bf44b",
  "zarqan/payslip":
    "a4fc8be3967d3810c142cc0a97613a9ae0bc9abe894fee83cfc555561733bd80",
  "elnilein/report":
    "5565529bbcef2965ac2403ba5a7aa7db6248c2ce1f0e3b10aad3242dbb095843",
  "elnilein/table":
    "a90684615c4ccb4f93498e5e98cca3fe6d54c1f82d22bf559a125277d4cfd4f1",
  "elnilein/letter":
    "0844c9d33de8b0b0138184321741948ad9344ef0972838753c43c5890344ff2c",
  "elnilein/summary":
    "efc8785b727c602eb6da6441edaebdfe36a75275283fce6bae485be2f8fdad2b",
  "elnilein/summaryHidden":
    "6ca9652b747b4bad14add101e94d91e242288735a3029677dd5021d230d23bbd",
  "elnilein/summaryIt":
    "6ca9652b747b4bad14add101e94d91e242288735a3029677dd5021d230d23bbd",
  "elnilein/payslip":
    "fb13c474b259f49ce780833709ca0937afcb5899e79e8628c5950e5b7c3cefc2",
};

describe("English PDFs are byte-identical to before the Arabic work", () => {
  it("every fixture hashes to the pinned value", () => {
    const got: Record<string, string> = {};
    for (const tenant of ["zarqan", "elnilein"]) {
      use(tenant);
      for (const [k, f] of Object.entries(FIXTURES)) {
        got[`${tenant}/${k}`] = sha(f());
      }
    }
    expect(got).toEqual(ENGLISH_BYTES);
  });
});
