import type { ComponentType } from "react";
import type { ViewProps } from "../../views";
import { DewsStatementScreen, PensionContributionsScreen }
  from "./PensionReports";
import { EN } from "./words";

/** Pension and DEWS reports for the Reports router (HR and GM). */
export const PENSION_SCREENS: Record<string, {
  view: ComponentType<ViewProps> }> = {
  "pension-contributions": { view: PensionContributionsScreen },
  "dews-statement": { view: DewsStatementScreen },
};

export const PENSION_BLURBS: Readonly<Record<string, string>> = {
  "reports.pension-contributions": EN["p.blurb"],
  "reports.dews-statement": EN["d.blurb"],
};
