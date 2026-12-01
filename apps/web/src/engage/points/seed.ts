import type { PointsData } from "./types";

/**
 * The starting points state: no praise, no requests, no reports, and a
 * small FICTIONAL rewards catalogue that HR maintains. Costs are points
 * only; nothing here is money.
 */
export const POINTS_INITIAL: PointsData = {
  grants: [],
  redemptions: [],
  reports: [],
  next: 1,
  catalogue: [
    { id: "rw-plant", name: "Desk plant", active: true, points: 40,
      description: "A small plant for your desk, chosen with HR." },
    { id: "rw-book", name: "Book token", active: true, points: 60,
      description: "A book of your choice from a list HR keeps." },
    { id: "rw-lunch", name: "Team lunch", active: true, points: 150,
      description: "Lunch for your team, booked by HR for one day." },
    { id: "rw-cert", name: "Certificate of thanks", active: true,
      points: 20, description: "A framed certificate, signed by HR." },
  ],
};
