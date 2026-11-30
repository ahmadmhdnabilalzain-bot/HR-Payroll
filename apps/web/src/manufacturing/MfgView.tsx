import type { ViewProps } from "../kernel/ui";
import { Wall } from "./Bits";
import { BomsPage } from "./BomsPage";
import { CapacityPage } from "./CapacityPage";
import { CostingPage } from "./CostingPage";
import { MrpPage } from "./MrpPage";
import { OrdersPage } from "./OrdersPage";
import { Overview } from "./Overview";
import { PartsPage } from "./PartsPage";
import { RoutingsPage } from "./RoutingsPage";
import { useMfg } from "./useMfg";

/** `#/mfg/...`: the one view the module registers. A seat without
 * access gets a heading and one line, never a figure. */
export function MfgView(_p: ViewProps) {
  const st = useMfg();
  if (!st.allowed) return <Wall st={st} />;
  const [a, ...rest] = _p.rest;
  switch (a) {
    case "parts": return <PartsPage st={st} rest={rest} />;
    case "boms": return <BomsPage st={st} rest={rest} />;
    case "routings": return <RoutingsPage st={st} rest={rest} />;
    case "orders": return <OrdersPage st={st} rest={rest} />;
    case "mrp": return <MrpPage st={st} />;
    case "capacity": return <CapacityPage st={st} />;
    case "costing": return <CostingPage st={st} rest={rest} />;
    default: return <Overview st={st} />;
  }
}
