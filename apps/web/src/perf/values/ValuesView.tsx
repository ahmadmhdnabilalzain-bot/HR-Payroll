import { useDemo } from "../../demo/state";
import type { ViewProps } from "../../kernel/ui";
import { Outside } from "../../shell/Outside";
import { PerfGate } from "../switches/Gate";
import { ValuesList } from "./List";
import { Manage } from "./Manage";
import { ValuesReport } from "./Report";

/**
 * `#/perf-values` (the list, everyone who can see it), `/manage` (HR and
 * the General manager) and `/report` (HR, the General manager and
 * managers). Wrapped in the performance switch: off, the page says the
 * feature is not on for the company.
 */
export function ValuesView(p: ViewProps) {
  const { state } = useDemo();
  const [page] = p.rest;
  const hrGm = state.role === "hr" || state.role === "gm";
  return (
    <PerfGate id="values">
      {page === "manage" ? (hrGm ? <Manage /> : <Outside />)
        : page === "report" ? (hrGm || state.role === "manager"
          ? <ValuesReport /> : <Outside />)
          : state.role === "it" ? <Outside /> : <ValuesList />}
    </PerfGate>
  );
}
