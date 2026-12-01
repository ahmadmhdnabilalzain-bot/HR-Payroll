import { HirePlusGate } from "../hireplus/Gate";
import { useDemo } from "../demo/state";
import type { ViewProps } from "../kernel/ui";
import { Outside } from "../shell/Outside";
import { maySee } from "./access";
import { BoardsList } from "./BoardsList";
import { BoardsReport } from "./BoardsReport";
import { PositionPage } from "./PositionPage";

/**
 * `#/job-boards`: the Demo connectors and the open positions;
 * `#/job-boards/<reqKey>`: one position's posting on each board;
 * `#/job-boards/report`: the report by board. Off until the switch
 * "Job boards (Demo connectors)" is on. HR acts; the General manager
 * reads; anyone else gets the standard outside-your-view page.
 */
export function JobBoards(p: ViewProps) {
  return (
    <HirePlusGate id="boards">
      <Screen rest={p.rest} />
    </HirePlusGate>
  );
}

function Screen({ rest }: { rest: string[] }) {
  const { state } = useDemo();
  if (!maySee(state.role)) return <Outside />;
  const [first] = rest;
  if (first === undefined) return <BoardsList />;
  if (first === "report") return <BoardsReport />;
  return <PositionPage reqKey={first} />;
}
