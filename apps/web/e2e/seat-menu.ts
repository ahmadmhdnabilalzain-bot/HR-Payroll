import { GRANTS } from "../src/nav/seats";
import { grantSeatKeys } from "../../../scripts/ui-conformance-static.mjs";

export { grantSeatKeys };

/**
 * The role menu's name for a grant seat: its label (nav/seats.ts), as
 * the menu item starts with it ("Sales manager Rashid Al Falasi"). The
 * specs find the seats with grantSeatKeys() (route lists), so no seat is
 * named in a spec or in the audit.
 */
export function seatMenuName(id: string): RegExp {
  const g = GRANTS.find((x) => x.id === id);
  if (g === undefined) throw new Error(`no grant seat: ${id}`);
  return new RegExp(`^${g.label.en.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`);
}
