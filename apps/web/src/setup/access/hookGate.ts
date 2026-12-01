import type { Role } from "../../demo/state";
import { featureOn } from "../../feature-switch/mirror";

/**
 * Who may open the webhook pages (event types, add endpoint, the record
 * with its signed-delivery tab and replay). The seats are the ones the
 * Webhooks area is given in nav/areas/setup-access.ts. The route checks
 * this by address, so a seat not in the list is refused when it types
 * the URL, not only when it follows a link.
 */
export const HOOK_SEATS: readonly Role[] = ["hr", "gm"];

/**
 * True when the seat may open this Setup address (`rest` after setup).
 * The event types page and the add page are new, so they also need the
 * Webhooks switch on. The endpoint record stays open with the switch
 * off (it is live today); its signed-delivery tab is then left out by
 * the record view, not refused here.
 */
export function hookRouteAllowed(role: Role, rest: readonly string[],
  switchOn: boolean = featureOn("webhooks")): boolean {
  const [group = "", page = "", id = ""] = rest;
  if (group !== "connections") return true;
  if (page !== "events" && page !== "hooks") return true;
  if (!HOOK_SEATS.includes(role)) return false;
  const isNew = page === "hooks" && id === "new";
  if (page === "events" || isNew) return switchOn;
  return true;
}
