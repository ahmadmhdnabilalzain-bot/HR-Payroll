import { acceptsKind } from "./channels";
import type {
  NcChannelId,
  NcCode,
  NcKind,
  NcRoutes,
  NcSetting,
} from "./types";
import { NC_KINDS } from "./types";

/**
 * The routing table: which connector each kind goes to. A company may
 * move a kind to another connector only if that connector accepts it
 * (a protected payslip link never goes to a chat tool).
 */
export const NC_DEFAULT_ROUTES: NcRoutes = {
  "payslip-ready": "messaging-app-demo",
  "pay-paid": "chat-tool-a",
  "leave-booked": "messaging-app-demo",
  "leave-declined": "messaging-app-demo",
  "decision-request": "chat-tool-a",
  "leave-reminder": "chat-tool-b",
  "signoff-request": "chat-tool-a",
  "signoff-reminder": "chat-tool-b",
  "test-notice": "sms-demo",
};

/** Null when the kind may go to the connector, else the code why not. */
export function whyNotRoute(routes: NcRoutes, k: NcKind, ch: NcChannelId)
  : NcCode | null {
  if (!acceptsKind(ch, k)) return "NC_CHANNEL_REFUSED";
  return routes[k] === ch ? null : "NC_NOT_ROUTED";
}

/** Every kind with its connector, in table order. */
export const routeRows = (routes: NcRoutes): readonly
  { kind: NcKind; channel: NcChannelId }[] =>
  NC_KINDS.map((kind) => ({ kind, channel: routes[kind] }));

/** The company's starting setting: the switch is OFF, so nothing goes
 * out until HR turns it on in Setup. Quiet hours run 21:00 to 07:00. */
export const NC_DEFAULT_SETTING: NcSetting = { on: false,
  routes: NC_DEFAULT_ROUTES, quiet: { from: "21:00", to: "07:00" } };
