import { useGranted } from "../nav/useGranted";
import { useDemo } from "../demo/state";
import { Outside } from "../time/Outside";
import type { ViewProps } from "../views";
import { Assets } from "./Assets";
import { ItRecord } from "./ItRecord";
import { ItReport } from "./ItReport";
import { Queue } from "./Queue";
import { Stock } from "./Stock";

/**
 * `#/it`: the IT area (Operations). `#/it/requests` (the queue),
 * `#/it/requests/<id>` (a request), `#/it/stock`, `#/it/assets`,
 * `#/it/report`. The IT manager works it; HR and the GM read it;
 * everyone else is sent to their own pages. No pay is on any of them.
 */
export function ItView(p: ViewProps) {
  const { state } = useDemo();
  const granted = useGranted();
  if (state.role !== "it" && state.role !== "hr" && state.role !== "gm" &&
    !granted) {
    return <Outside />;
  }
  const [page, id] = p.rest;
  switch (page) {
    case undefined:
    case "requests":
      return id === undefined ? <Queue /> : <ItRecord key={id} id={id} />;
    case "stock": return <Stock />;
    case "assets": return <Assets />;
    case "report": return <ItReport />;
    default: return <Outside />;
  }
}
