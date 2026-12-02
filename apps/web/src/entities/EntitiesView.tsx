import type { ViewProps } from "../kernel/ui";
import { Outside } from "../shell/Outside";
import { GroupGate } from "./GroupGate";
import { Overview } from "./Overview";
import { Profile } from "./Profile";
import { SetupSwitch } from "./SetupSwitch";
import { GroupPay } from "./GroupPay";
import { Ledger } from "./Ledger";
import { Rates } from "./Rates";
import { Moves } from "./Moves";
import tpl from "../ui/templates/templates.module.css";
import { Recharges } from "./Recharges";

/**
 * `#/entities` (All entities), `#/entities/profile`, `/rates`, `/pay`,
 * `/ledger`, `/moves`, `/recharges` and `/setup` (the Group view
 * switch, reachable even while the group is off). Every page but the
 * switch waits behind the gate: group view on, and a seat that may see.
 */
export function EntitiesView(p: ViewProps) {
  const [a, ...rest] = p.rest;
  if (a === "setup") {
    return <div className={tpl.page}><SetupSwitch /></div>;
  }
  const page = (() => {
    switch (a) {
      case undefined: return <Overview />;
      case "profile": return <Profile id={rest[0]} />;
      case "rates": return <Rates />;
      case "pay": return <GroupPay person={rest[0]} />;
      case "ledger": return <Ledger id={rest[0]} />;
      case "moves": return <Moves />;
      case "recharges": return <Recharges />;
      default: return null;
    }
  })();
  if (page === null) return <Outside missing />;
  return <div className={tpl.page}><GroupGate>{page}</GroupGate></div>;
}
