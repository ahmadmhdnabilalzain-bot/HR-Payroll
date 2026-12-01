import type { ViewProps } from "../../kernel/ui";
import { PerfGate } from "../switches/Gate";
import { PipDetail } from "./PipDetail";
import { PipList } from "./PipList";

/** `#/perf-pip` and `#/perf-pip/<planId>`, behind the feature's switch. */
export function PipView(p: ViewProps) {
  const [id] = p.rest;
  return (
    <PerfGate id="pip">
      {id === undefined ? <PipList /> : <PipDetail id={id} />}
    </PerfGate>
  );
}
