import type { Area } from "../nav/types";
import type { AreaGroup } from "../kernel/define";
import { deskOn } from "./flags";

/**
 * An idea's nav areas, or none while its module is off for this
 * tenant: an off module leaves no link, no panel row, no palette hit
 * and no Home tile (24q rule 4). The registry builds the area list
 * once, on first use, and the tenant does not change while the page is
 * open, so reading the flag here is enough.
 */
export function deskAreas(id: string, areas: readonly Area[])
  : readonly AreaGroup[] {
  return deskOn(id) ? [{ group: id, areas }] : [];
}

/** The route every desk area opens: `#/desk/<path>`. */
export const at = (path: string, ...more: string[]) =>
  ({ section: "desk" as const, rest: [path, ...more] });
