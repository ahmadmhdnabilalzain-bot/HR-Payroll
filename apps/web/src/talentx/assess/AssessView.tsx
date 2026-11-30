import { useDemo } from "../../demo/state";
import type { ViewProps } from "../../kernel/ui";
import { Outside } from "../../shell/Outside";
import { TalentGate } from "../switch/Gate";
import { maySeeAny } from "./access";
import { Interviews } from "./Interviews";
import { CandidateResults, Results } from "./Results";
import { Sets } from "./Sets";
import { useSay } from "./words";

/**
 * `#/talent-assess/interviews`, `/sets`, `/results` and
 * `/candidate/<id>`. HR edits, the General manager reads, a hiring
 * manager reads their own candidates and files their own scorecard;
 * question sets are HR and the General manager only. IT and the
 * employee are outside.
 */
export function AssessView(p: ViewProps) {
  const { state } = useDemo();
  const say = useSay();
  const [page, id] = p.rest;
  return (
    <TalentGate id="assess" title={say("gate")}>
      {!maySeeAny(state.role) ? <Outside /> : (() => {
        switch (page) {
          case "interviews": return <Interviews />;
          case "sets": return state.role === "manager" ? <Outside />
            : <Sets />;
          case "results": return <Results />;
          case "candidate": return id === undefined ? <Outside missing />
            : <CandidateResults id={id} />;
          default: return <Interviews />;
        }
      })()}
    </TalentGate>
  );
}
