import type { ProviderId } from "./types";

/**
 * Which way a document goes for signature (the fallback rule). The
 * built-in typed-name and drawn signing is the default and the fallback:
 * a document goes to the provider only when the person chose it, the
 * Setup switch is on, the connector answers and the send worked. Any
 * other case goes to built-in signing with the reason kept on record.
 * Pure: the same input always gives the same route.
 */
export type RouteChoice = "provider" | "built-in";

export type FallbackReason =
  | "chosen"
  | "switched-off"
  | "unavailable"
  | "send-failed";

export type RouteDecision =
  | { route: "provider"; provider: ProviderId }
  | { route: "built-in"; reason: FallbackReason };

export interface FallbackInput {
  choice: RouteChoice;
  /** The Setup switch. */
  enabled: boolean;
  /** Whether the provider's connector answers now. */
  reachable: boolean;
  /** The send attempt, when one has been made. */
  send: "not-tried" | "ok" | "failed";
}

export function routeFor(i: FallbackInput, provider: ProviderId)
  : RouteDecision {
  if (i.choice === "built-in") return { route: "built-in", reason: "chosen" };
  if (!i.enabled) return { route: "built-in", reason: "switched-off" };
  if (!i.reachable) return { route: "built-in", reason: "unavailable" };
  if (i.send === "failed") return { route: "built-in", reason: "send-failed" };
  return { route: "provider", provider };
}
