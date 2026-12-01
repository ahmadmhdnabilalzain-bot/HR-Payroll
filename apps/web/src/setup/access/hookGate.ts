import type { Role } from "../../demo/state";
import { featureOn } from "../../feature-switch/mirror";

/**
 * Who may open the NEW webhook pages: event types, add endpoint, and
 * inside an endpoint record the signed-delivery tab and the replay
 * button. These are HR and the General manager only (the Webhooks area
 * in nav/areas/setup-access.ts gives them), and the event types and
 * add pages also need the Webhooks switch on.
 */
export const HOOK_SEATS: readonly Role[] = ["hr", "gm"];

/**
 * Who may open the webhook pages that existed before the switches: the
 * endpoint list and each endpoint record (with its deliveries tab and
 * resend). The IT manager had these before C4, through the Webhooks
 * area that every Setup area HR can reach is also theirs (nav/registry
 * roleAllows), so the address keeps that access: the same page, at the
 * same address, with the same content. Manager and employee are refused
 * by the shell's route guard (mayOpen) before this check runs.
 */
export const HOOK_LIST_SEATS: readonly Role[] = ["hr", "gm", "it"];

/**
 * True when the seat may open this Setup address (`rest` after setup).
 * The event types page and the add page are new, so they also need the
 * Webhooks switch on. The endpoint record stays open with the switch
 * off (it is live today); its signed-delivery tab is then left out by
 * the record view, not refused here.
 */
export function hookRouteAllowed(role: Role, rest: readonly string[],
  switchOn: boolean = featureOn("webhooks")): boolean {
  const [group = "", page = "", id = "", tab = ""] = rest;
  if (group !== "connections") return true;
  if (page !== "events" && page !== "hooks") return true;
  if (page === "events") return HOOK_SEATS.includes(role) && switchOn;
  if (id === "new") return HOOK_SEATS.includes(role) && switchOn;
  if (id !== "" && tab === "signed") return HOOK_SEATS.includes(role);
  return HOOK_LIST_SEATS.includes(role);
}
