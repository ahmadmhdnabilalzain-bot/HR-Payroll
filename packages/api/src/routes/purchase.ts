import type {
  PurchaseMatchRequest,
  PurchaseQuoteCompareRequest,
  PurchaseRouteRequest,
} from "@payroll/contract";
import { compareQuotes, matchWithTolerance, signOffRoute }
  from "@payroll/engine";
import type { AppDeps } from "../deps";
import { register, type App, type ReqCtx } from "../http/context";
import { ApiError } from "../http/errors";

/**
 * Purchase (task 17): stateless calculations over the engine's rules.
 * No database row is read or written; the body is the whole input. A
 * figure the engine refuses (a total beyond a safe integer) answers
 * VALIDATION_FAILED, never a rounded number.
 */
const calc = <T>(f: () => T): T => {
  try {
    return f();
  } catch (e) {
    if (e instanceof RangeError) {
      throw new ApiError("VALIDATION_FAILED", e.message);
    }
    throw e;
  }
};

export function registerPurchaseRoutes(app: App, deps: AppDeps): void {
  register(app, deps, "purchaseMatch",
    async (ctx: ReqCtx<PurchaseMatchRequest>) =>
      calc(() => matchWithTolerance(ctx.body.lines, ctx.body.tolerances)));
  register(app, deps, "purchaseCompareQuotes",
    async (ctx: ReqCtx<PurchaseQuoteCompareRequest>) =>
      calc(() => compareQuotes(ctx.body.lines, ctx.body.quotes,
        ctx.body.asOf)));
  register(app, deps, "purchaseRoute",
    async (ctx: ReqCtx<PurchaseRouteRequest>) =>
      calc(() => ({ steps: signOffRoute(ctx.body.amountFils,
        ctx.body.costCentre, ctx.body.rules) })));
}
