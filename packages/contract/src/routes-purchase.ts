import {
  PurchaseMatchRequest,
  PurchaseMatchResult,
  PurchaseQuoteCompareRequest,
  PurchaseQuoteComparison,
  PurchaseRouteRequest,
  PurchaseRouteResult,
} from "./purchase";
import { ALL_ROLES, ten, type RouteDef } from "./route-def";

/**
 * Purchase (task 17): three stateless calculations over the engine's
 * purchase rules. Nothing is read or stored; the answer depends only on
 * the body, so every role may call them.
 */
export const PURCHASE_ROUTES: readonly RouteDef[] = [
  ten(ALL_ROLES, { id: "purchaseMatch", method: "POST",
    path: "/v1/purchase/match", body: PurchaseMatchRequest,
    response: PurchaseMatchResult }),
  ten(ALL_ROLES, { id: "purchaseCompareQuotes", method: "POST",
    path: "/v1/purchase/quotes/compare", body: PurchaseQuoteCompareRequest,
    response: PurchaseQuoteComparison }),
  ten(ALL_ROLES, { id: "purchaseRoute", method: "POST",
    path: "/v1/purchase/route", body: PurchaseRouteRequest,
    response: PurchaseRouteResult }),
];
