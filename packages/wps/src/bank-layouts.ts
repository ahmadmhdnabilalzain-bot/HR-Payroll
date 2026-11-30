/**
 * Named-bank layouts (LEDGER 24da row 23). One line per layout, and
 * only for a bank whose file specification we could read in public.
 * Every one is labelled as our reading of the published document.
 * It is never a claim that the bank accepts the file.
 */
export interface BankLayoutInfo {
  readonly id: string;
  readonly bank: string;
  readonly labelEn: string;
  readonly labelAr: string;
  readonly source: string;
}

export const BANK_LAYOUT_LABEL_EN =
  "as we read the bank's published specification";
export const BANK_LAYOUT_LABEL_AR =
  "كما نقرأ المواصفات التي نشرها البنك";

export const bankLayouts: readonly BankLayoutInfo[] = [
  {
    id: "cbd-wps-format-desc",
    bank: "Commercial Bank of Dubai",
    labelEn: BANK_LAYOUT_LABEL_EN,
    labelAr: BANK_LAYOUT_LABEL_AR,
    source: "docs/research/2026-11-30-bank-layout-sources.md",
  },
];
