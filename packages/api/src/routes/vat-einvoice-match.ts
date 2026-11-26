import type { AppDeps } from "../deps";
import {
  createPurchase,
  match,
  matchSuggestionsFor,
  unmatch,
} from "../einvoicing/matching";
import { register, type App } from "../http/context";

/** Plan 12 Task 13: matching received e-invoices to purchases. */
export function registerVatMatchRoutes(app: App, deps: AppDeps): void {
  register(app, deps, "getEinvoiceMatchSuggestions", matchSuggestionsFor);
  register(app, deps, "matchEinvoice", match);
  register(app, deps, "unmatchEinvoice", unmatch);
  register(app, deps, "createPurchaseFromEinvoice", createPurchase);
}
