import { buildDemoSource } from "../../src/demo/data/adapter";
import type { DemoState } from "../../src/demo/state";
import { registry } from "../../src/kernel/registry";
import { enabled } from "../../src/tenant/modules";

/** The bell rows the registry makes for a state (module on or off). */
export const noteRows = (s: DemoState) => {
  const d = buildDemoSource().at({});
  return registry().notes(enabled).flatMap((p) => p.provide(d, s));
};
