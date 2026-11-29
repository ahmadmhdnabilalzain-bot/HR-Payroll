/**
 * Demo data barrel: pure TypeScript (safe in a browser bundle),
 * deterministic, FICTIONAL (no real bank, person or account).
 *
 * FROZEN: do not add a line here. A new data file is imported by its
 * own path, `@payroll/demo-data/<file>` (a subpath export in
 * package.json), so adding one never edits this file. The barrel test
 * (tests/barrel-frozen.test.ts) fails if a line is added.
 */
export * from "./types";
export * from "./calendar";
export * from "./fake-ids";
export * from "./rng";
export * from "./roster";
export * from "./pay-inputs";
export * from "./pension";
export * from "./payroll";
export * from "./leave";
export * from "./company";
export * from "./selectors";
export * from "./summaries";
export * from "./notes";
export * from "./settlement";
export * from "./issues";
export * from "./iban-fix";
export * from "./display";
export * from "./explain";
export * from "./serialize";
export * from "./labels";
export type { DemoLabelKey } from "./labels-en";
export { expiryState } from "./workplace";
export * from "./pay";
export * from "./time";
export * from "./papers";
export * from "./wp7";
export * from "./wp9";
export * from "./wp3";
export * from "./wp2";
export * from "./wp10";
export * from "./wpd-structure";
export * from "./wpd-templates";
export * from "./grades";
export * from "./wpd-cost";
export * from "./wpd-talent";
export * from "./wpe-safety";
export * from "./wpe-requests";
export * from "./wpe-expiry";
export * from "./wpe-gov-letters";
export * from "./wpe-waiting";
export * from "./wpe-policies";
export * from "./wpe-exit-files";
export * from "./wpe-brief";
export * from "./wpe-exit";
export * from "./wpe-connect";
export * from "./wpe-prior";
export * from "./wpe-payroll-extras";
export * from "./wpe-more";
export * from "./wpe-erp";
export * from "./wpe-privacy";
export * from "./wpe-verify";
export * from "./wpe-rule-change";
export * from "./wpe-planning";
export * from "./wpe-audit";
export * from "./wpe-time-finish";
export * from "./wpe-esign";
export * from "./wpe-bonus";
export * from "./wpe-commission";
export * from "./wpe-checks";
export * from "./wpe-sandbox";
export * from "./clock";
export * from "./wpe-referrals";
export * from "./wpe-hiring";
export * from "./wpf-signing";
export * from "./wpg-it";
export * from "./wpg-fleet";
export * from "./wpg-fleet-lines";
export * from "./home-board";
export * from "./work-today";
export * from "./wpe-messages";
export * from "./recon";
export * from "./recon-match";
export * from "./wpf-pro";
export * from "./appraisal";
export * from "./appraisal-logic";
export * from "./appraisal-seed";
export * from "./shifts-core";
export * from "./shifts-rules";
export * from "./shifts-cover";
export * from "./shifts-seed";
export * from "./shifts-pay";
export * from "./wpr-recruiting";
export * from "./okr";
