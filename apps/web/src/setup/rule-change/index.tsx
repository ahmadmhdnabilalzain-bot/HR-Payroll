import { lazy, Suspense } from "react";
import type { ViewProps } from "../../views";
import { SetupLoading } from "../wait";

/**
 * `#/setup/rule-change`: the S09 preview (WP28). It re-runs payslips
 * through the engine, so it loads as its own chunk.
 */
const Screen = lazy(() => import("./RuleChange")
  .then((m) => ({ default: m.RuleChange })));

export function SetupRuleChange(_p: ViewProps) {
  return (
    <Suspense fallback={<SetupLoading />}>
      <Screen />
    </Suspense>
  );
}
