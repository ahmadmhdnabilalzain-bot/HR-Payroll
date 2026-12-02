import type { VersionHistory } from "@payroll/tenant";
import type { DemoData } from "../demo/data/types";
import { personFor } from "../demo/time-off";
import type { RuleEdit } from "../setup/rules/state";
import { versionsOf } from "../setup/record/record";
import { seedHistory } from "./seed";

/**
 * The company's configuration versions: the seeded history, then the
 * versions the Setup rule edits make (setup/record/record.ts). Pure.
 */
export function currentHistory(d: DemoData,
  edits: readonly RuleEdit[]): VersionHistory {
  const name = (r: "hr" | "gm"): string =>
    d.people.person(personFor(d, r))?.name.en ?? r;
  return versionsOf(seedHistory(name("hr"), name("gm")), edits);
}
