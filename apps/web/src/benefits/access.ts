import type { Role } from "../demo/state";

/**
 * Who may open the catalogue and the company report: HR and the General
 * manager, and never a read-only seat. This is the same rule the
 * registry applies to the benefits areas (nav/areas), repeated here so
 * the route page refuses by URL on its own, as the Projects view does.
 */
export const seesBenefits = (s: { role: Role; readOnly: boolean }): boolean =>
  (s.role === "hr" || s.role === "gm") && s.readOnly !== true;
