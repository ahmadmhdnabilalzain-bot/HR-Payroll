import type { Role } from "../../demo/state";

/**
 * Who may open the webhook pages (event types, add endpoint, the record
 * with its signed-delivery tab and replay). The seats are the ones the
 * Webhooks area is given in nav/areas/setup-access.ts. The route checks
 * this by address, so a seat not in the list is refused when it types
 * the URL, not only when it follows a link.
 */
export const HOOK_SEATS: readonly Role[] = ["hr", "gm"];

/** True when the seat may open this Setup address (`rest` after setup). */
export function hookRouteAllowed(role: Role,
  rest: readonly string[]): boolean {
  const [group = "", page = ""] = rest;
  if (group !== "connections") return true;
  if (page !== "events" && page !== "hooks") return true;
  return HOOK_SEATS.includes(role);
}
