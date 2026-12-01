import { hrefOf, navigate } from "../../demo/route";
import { useDemo } from "../../demo/state";
import { FeatureGate } from "../../feature-switch/Gate";
import type { ViewProps } from "../../views";
import { Hooks, HookRecord, Keys } from "./Connections";
import { HookAdd } from "./HookAdd";
import { HookEvents } from "./HookEvents";
import { Import, Location } from "./Data";
import { Review } from "./Review";
import { ApprovalRules, Separation, SignIn } from "./Rules";
import { SsoSetup } from "../../sso/SsoSetup";
import { Loading } from "./ui";
import { withAdded } from "./hookList";
import { hookRouteAllowed } from "./hookGate";
import { useAccess } from "./useAccess";
import { PermissionRecord, RoleRecord, RolesList, UserRecord, UsersList,
  WhoList, NotFound } from "./Users";

/**
 * The Setup screens for access, connections and data (WP9). Routes:
 * `#/setup/access/...`, `#/setup/connections/...`, `#/setup/data/...`.
 */
export function SetupAccess(p: ViewProps) {
  const access = useAccess();
  const { state } = useDemo();
  // The signed-delivery tab is a Webhooks page: while that switch is off
  // the record opens on its usual tab, so no new page shows.
  const webhooksOn = state.featureOn.webhooks;
  const [group = "", page = "", id, tab = ""] = p.rest;
  // Webhook pages are refused by address for the seats not given them.
  if (!hookRouteAllowed(state.role, p.rest)) {
    return <NotFound back={hrefOf("s", "setup")} />;
  }
  if (access === null) return <Loading />;
  // Endpoints added in this demo sit beside the seeded ones.
  const d = withAdded(access, state.hooksAdded);
  const onTab = (t: string): void => navigate("setup", group, page,
    id ?? "", t);
  switch (`${group}/${page}`) {
    case "access/users":
      return id === undefined ? <UsersList d={d} />
        : <UserRecord d={d} id={id} tab={tab} onTab={onTab} />;
    case "access/roles":
      return id === undefined ? <RolesList d={d} />
        : <RoleRecord d={d} id={id} tab={tab} onTab={onTab} />;
    case "access/who":
      return id === undefined ? <WhoList d={d} />
        : <PermissionRecord d={d} id={id} />;
    case "access/rules": return <ApprovalRules d={d} />;
    case "access/separation": return <Separation d={d} />;
    case "access/sign-in": return <SignIn d={d} />;
    case "access/sso": return <FeatureGate id="sso"><SsoSetup /></FeatureGate>;
    case "access/review": return <Review d={d} />;
    case "connections/keys": return <Keys d={d} />;
    case "connections/events": return <FeatureGate id="webhooks">
      <HookEvents d={d} /></FeatureGate>;
    case "connections/hooks":
      if (id === "new") return <FeatureGate id="webhooks">
        <HookAdd d={d} /></FeatureGate>;
      return id === undefined ? <Hooks d={d} />
        : <HookRecord d={d} id={id} tab={webhooksOn || tab !== "signed"
          ? tab : ""} onTab={onTab} />;
    case "data/import": return <Import d={d} />;
    case "data/location": return <Location d={d} />;
    default: return <NotFound back={hrefOf("s", "setup")} />;
  }
}
