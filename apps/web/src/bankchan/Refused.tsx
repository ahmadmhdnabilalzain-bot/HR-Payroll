import type { ViewProps } from "../kernel/ui";
import { NotOn } from "../tenant/NotOn";
import { moduleTitle } from "../tenant/modules";
import { Outside } from "../shell/Outside";
import { STATUS_MODULE, statusOn } from "./gate";

/**
 * The bank channel's refusal: the page a deep link under `#/bankchan`
 * shows when the route guard refuses the seat (nav/registry.ts). It is
 * the standard seat refusal ("This page is for HR", "This page is
 * outside your view"), the same as every other page the seat may not
 * open. It shows no pay and no batch.
 *
 * One order is fixed here. The Payment status page is checked for its
 * switch first: while Direct bank payment is off it is "not on for your
 * company" for every seat, the IT manager included, and only then the
 * seat refusal. Both checks run before any content, so neither page
 * shows a figure.
 */
export function BankChannelRefused(p: ViewProps) {
  if (p.rest[0] === "status" && !statusOn()) {
    return <NotOn title={moduleTitle(STATUS_MODULE)} />;
  }
  return <Outside />;
}
