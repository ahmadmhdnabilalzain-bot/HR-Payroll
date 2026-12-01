import { useDemo } from "../../demo/state";
import type { ViewProps } from "../../kernel/ui";
import { Outside } from "../../shell/Outside";
import { PerfGate } from "../switches/Gate";
import { Assess } from "./Assess";
import { Detail } from "./Detail";
import { Editor } from "./Editor";
import { Framework } from "./Framework";
import { Gaps } from "./Gaps";

/** `#/perf-competency`: the framework (HR, General manager) or the
 * assessments (others); `/assess`; `/gaps`; `/new`; `/<competencyId>`
 * (read, every seat that can open the page) and `/<competencyId>/edit`
 * (HR and General manager). The IT seat is outside. */
export function CompetencyView(p: ViewProps) {
  const { state } = useDemo();
  const [page, sub] = p.rest;
  const hrGm = state.role === "hr" || state.role === "gm";
  const lead = hrGm || state.role === "manager";
  return (
    <PerfGate id="competency">
      {state.role === "it" ? <Outside /> : (() => {
        if (page === undefined) return hrGm ? <Framework />
          : <Assess />;
        if (page === "assess") return hrGm ? <Gaps /> : <Assess />;
        if (page === "gaps") return lead ? <Gaps /> : <Outside />;
        if (page === "new") return hrGm ? <Editor id={null} />
          : <Outside />;
        if (sub === "edit") return hrGm ? <Editor id={page} />
          : <Outside />;
        return <Detail id={page} />;
      })()}
    </PerfGate>
  );
}
