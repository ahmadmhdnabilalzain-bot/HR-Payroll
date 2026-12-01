import { Page } from "../ledger/bits";
import { useDemo } from "../demo/state";
import type { ViewProps } from "../views";
import { Outside } from "../shell/Outside";
import { PageHead } from "../ui/templates";
import { ConnectorPage } from "./ConnectorPage";
import { ListPage } from "./ListPage";
import { MapPage } from "./MapPage";
import { connectorOf } from "./registry";
import { RunsPage } from "./RunsPage";
import { useSay } from "./words";

/**
 * `#/demo-connectors`, `#/demo-connectors/<id>`, `.../<id>/map` and
 * `.../<id>/runs`. HR and the General manager only: a deal's value is
 * money, so the IT manager and everyone else are outside.
 */
export function DemoConnectorsView(p: ViewProps) {
  const { state } = useDemo();
  const say = useSay();
  if (state.role !== "hr" && state.role !== "gm") return <Outside />;
  const [id, sub] = p.rest;
  if (id === undefined) return <ListPage />;
  const c = connectorOf(id);
  if (c === undefined) {
    return (
      <Page>
        <PageHead title={say("l.title")} lede={say("l.unknown")}
          back={{ label: say("c.back"), href: "#/demo-connectors" }} />
      </Page>);
  }
  if (sub === "map") return <MapPage connector={c} />;
  if (sub === "runs") return <RunsPage connector={c} />;
  return <ConnectorPage connector={c} />;
}
