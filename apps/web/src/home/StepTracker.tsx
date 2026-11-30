import { steps } from "../demo/derive";
import type { DemoData } from "../demo/data/types";
import { hrefOf } from "../demo/route";
import type { DemoState } from "../demo/state";

/**
 * The pay-run step the month is on now (Review, Fix, Sign off, Pay).
 * The steps are drawn by the spine (PaySpine); this is only the
 * address of the current one, for links that say "continue".
 */
export function currentStepHref(d: DemoData, st: DemoState): string {
  const now = steps(d, st).find((x) => x.state === "now");
  return hrefOf("pay-run", now?.id ?? "pay");
}
