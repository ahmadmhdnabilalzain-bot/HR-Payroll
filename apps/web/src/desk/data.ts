/**
 * The one door to the desk's seed data (`@payroll/demo-data/desk`): the
 * boundary test lets only a data file import the package, so every desk
 * file reads the seeds from here. FICTIONAL, for the demo.
 */
export * from "@payroll/demo-data/desk";
/** Batch 2 seeds: access systems, trainings, plans, vendors, fuel. */
export * from "@payroll/demo-data/desk-more";

/** The engine's day figures, read as of any date (intel-pay). */
export {
  agencyFeeOf,
  FORBIDDEN_WORDS,
  tickerEmployedOn,
  tickerEvents,
  tickerOn,
  type DemoCompany,
  type TickerEvent,
} from "@payroll/demo-data";
