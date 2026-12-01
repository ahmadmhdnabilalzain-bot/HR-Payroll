import type { SeatHolder } from "../demo/seats";

/**
 * The CRM and sales seats: the existing roster people who hold the
 * sales manager, sales representative, service desk manager and service
 * desk agent seats (nav/seats.ts). They come with this module, so a
 * client copy that deletes the folder loses these seats and nothing
 * else. None is in SEAT_PEOPLE (demo/fill-seats.ts), so no seat fill
 * writes to them, and a grant never reaches pay.
 */
export const CRM_SEAT_HOLDERS: readonly SeatHolder[] = [
  { id: "emp-011", job: "head-of-corporate", grants: ["sales_manager"] },
  { id: "emp-013", job: "relationship-manager", grants: ["sales_rep"] },
  { id: "emp-006", job: "customer-service-officer",
    grants: ["service_manager"] },
  { id: "emp-010", job: "teller", grants: ["service_agent"] },
];
