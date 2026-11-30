import { useEffect } from "react";
import { navigate } from "../demo/route";
import type { ViewProps } from "../kernel/ui";
import { Outside } from "../shell/Outside";
import { useLabour } from "./act";
import { CrewCard, Crews } from "./Crews";
import { mayOpenCrews, mayOpenTrades } from "./model";
import { Papers } from "./Papers";
import { Report } from "./Report";
import { Trades } from "./Trades";

/**
 * `#/labour/<page>`: crews, crew papers, trades and the crews report.
 * The shell lets any seat reach an unlisted path, so the seat rule is
 * checked here too: a seat that may not open a page gets the same
 * "outside" answer as a page that does not exist.
 */
export function LabourView(p: ViewProps) {
  const { viewer } = useLabour();
  const [page, id] = p.rest;
  const crews = mayOpenCrews(viewer);
  useEffect(() => {
    if (page === undefined && crews) navigate("labour", "crews");
  }, [page, crews]);
  switch (page) {
    case undefined: return null;
    case "crews": return !crews ? <Outside />
      : id === undefined ? <Crews /> : <CrewCard id={id} />;
    case "papers": return crews ? <Papers /> : <Outside />;
    case "trades": return mayOpenTrades(viewer) ? <Trades /> : <Outside />;
    case "report": return mayOpenTrades(viewer) ? <Report /> : <Outside />;
    default: return <Outside />;
  }
}
