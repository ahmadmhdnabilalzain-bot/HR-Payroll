import type { ApiById, ApiCall, ApiItems } from "../call-types";
import type { Handler } from "../mock/context";

/**
 * The pay-run correction routes, as a route group in a file of its
 * own. The contract (`payroll-pay-corrections.ts`) and the server
 * routes come from another change; the screens come after both. Until
 * then the group is empty, so nothing here changes the client.
 *
 * To fill it, in this file only:
 *   1. add the methods to `PayCorrectionsClient` (wire types go through
 *      `api/contract.ts`, money to Fils there and nowhere else);
 *   2. map each method to its contract route id in
 *      `PAY_CORRECTION_ROUTES`;
 *   3. build it in `payCorrectionMethods` (the `call` and `items`
 *      helpers are the ones `build-client.ts` uses);
 *   4. answer it offline in `PAY_CORRECTION_HANDLERS` (the mock follows
 *      the route's roles, validation and error codes);
 *   5. add a mock test beside `mock-wps-route.test.ts`.
 * `client.ts`, `routes-map.ts`, `build-client.ts` and `mock-client.ts`
 * already spread this group in; they need no further edit.
 */
export type PayCorrectionsClient = Record<never, never>;

export type PayCorrectionMethod = keyof PayCorrectionsClient;

export const PAY_CORRECTION_ROUTES:
  Readonly<Record<PayCorrectionMethod, string>> = {};

export function payCorrectionMethods(_call: ApiCall, _items: ApiItems,
  _byId: ApiById): PayCorrectionsClient {
  return {};
}

export const PAY_CORRECTION_HANDLERS:
  Readonly<Record<PayCorrectionMethod, Handler>> = {};
