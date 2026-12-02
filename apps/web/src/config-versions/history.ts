import type { ConfigVersion, VersionHistory } from "@payroll/tenant";
import type { DemoData } from "../demo/data/types";
import { personFor } from "../demo/time-off";
import { seedHistory } from "./seed";

/**
 * The company's versions: the seeded history, then the versions made
 * in Setup during the demo (setup/record/record.ts). Pure.
 */
export function currentHistory(d: DemoData,
  added: readonly ConfigVersion[]): VersionHistory {
  const name = (r: "hr" | "gm"): string =>
    d.people.person(personFor(d, r))?.name.en ?? r;
  return [...seedHistory(name("hr"), name("gm")), ...added];
}
