import { useDemo } from "../demo/state";
import { Outside } from "../shell/Outside";
import { BranchPay } from "./BranchPay";
import { Coverage } from "./Coverage";
import { scopeOf } from "./model";
import { OpenShifts } from "./OpenShifts";
import { Patterns } from "./Patterns";
import { Reports } from "./Reports";
import { Roster } from "./Roster";
import { parseWhere } from "./route";

/**
 * `#/time-off/shifts[/<tab>[/<branch>[/<monday>]]]`. HR and the General
 * manager see every branch; a branch manager sees their own; everyone
 * else (and the IT manager) is outside the view. Branch pay is not for
 * a manager who runs no branch.
 */
export function Shifts({ rest }: { rest: string[] }) {
  const { data: d, state } = useDemo();
  const scope = scopeOf(d, state);
  if (scope.branchIds.length === 0) return <Outside />;
  const where = parseWhere(rest, d, scope);
  switch (where.tab) {
    case "coverage": return <Coverage where={where} scope={scope} />;
    case "open": return <OpenShifts where={where} scope={scope} />;
    case "patterns": return <Patterns where={where} scope={scope} />;
    case "pay": return <BranchPay where={where} scope={scope} />;
    case "reports": return <Reports where={where} scope={scope} />;
    default: return <Roster where={where} scope={scope} />;
  }
}
