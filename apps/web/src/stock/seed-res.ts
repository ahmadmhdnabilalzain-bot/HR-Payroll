import { DEFAULT_LOC, type Reservation } from "./model";

/**
 * The demo's stock holds, so the Reservations page is not empty. All
 * fictional, and the seeded items stay well above their reorder level
 * with them (cable 500 free of 600, vests 25 of 35), so the untouched
 * demo still has no low-stock row. A hold posts nothing:
 * - one for cabling work and one for site visitors, both still live;
 * - one whose last day has passed (shown as expired, units free);
 * - one released by the person who made it.
 */
const MAKER = "emp-027";

const hold = (n: number, itemId: string, qty: number, ref: string,
  date: string, until: string, status: Reservation["status"],
  closed: string): Reservation => ({ id: `res-s${n}`, itemId,
  locId: DEFAULT_LOC, qty, ref, date, until, status, closed, by: MAKER,
  on: date });

export const SEED_RES: readonly Reservation[] = [
  hold(1, "item-s4", 100, "Second floor network cabling", "2026-10-20",
    "2026-11-14", "held", ""),
  hold(2, "item-s5", 10, "Site visitors, November", "2026-10-22",
    "2026-11-06", "held", ""),
  hold(3, "item-s2", 2, "Print room, quarter-end reports", "2026-10-02",
    "2026-10-15", "held", ""),
  hold(4, "item-s3", 20, "Deep clean of the second floor", "2026-10-05",
    "2026-10-12", "released", "2026-10-09"),
];
