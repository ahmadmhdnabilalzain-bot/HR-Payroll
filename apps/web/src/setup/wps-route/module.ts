// NEEDS NATIVE REVIEW: the Arabic words are authored by Claude.
import { audit, defineModule, slice } from "../../kernel/define";
import { AREAS as WPS_ROUTE_AREAS } from "../../nav/areas/wps-route";
import { wpsRouteAudit } from "./audit";
import {
  reduceWpsRoute,
  WPS_ROUTE_INITIAL,
  type WpsRouteAction,
  type WpsRouteSlice,
} from "./state";

declare module "../../demo/state" {
  interface DemoState extends WpsRouteSlice {}
  interface ActionMap { "wps-route": WpsRouteAction }
}

const TYPES = { "wps-route-set": true } as const;

export default defineModule({
  id: "setup-wps-route",
  slices: () => [
    slice<WpsRouteAction>({ id: "wps-route", initial: WPS_ROUTE_INITIAL,
      types: TYPES, reduce: reduceWpsRoute }),
  ],
  areas: () => [{ group: "wps-route", areas: WPS_ROUTE_AREAS }],
  audit: () => [audit<WpsRouteAction>(TYPES, (a, c) =>
    wpsRouteAudit(a, c))],
});
