import {
  MessagingDemoSend,
  MessagingLog,
  MessagingLogEntry,
  MessagingOptIn,
  MessagingOptInSet,
  MessagingSettings,
  MessagingSettingsPut,
} from "./messaging-channel";
import {
  PrivacyRemovalCreate,
  PrivacyRemovalDecide,
  PrivacyRemovalList,
  PrivacyRemovalRequest,
  PrivacyRemovalSettings,
} from "./privacy-removal";
import { z } from "zod";
import { Id } from "./primitives";
import { ALL_ROLES, PAYROLL, ten, type RouteDef } from "./route-def";

/**
 * The messaging channel (24cw): everyone signed in (not the IT seat)
 * reads and sets only their own opt-in; HR and the owner read and set
 * the channel, read the send log and make a demo send, which records a
 * line and sends nothing. The IT seat is not admitted: it sees no pay
 * and has no use for these.
 */
export const MESSAGING_ROUTES: readonly RouteDef[] = [
  ten(ALL_ROLES, { id: "getMessagingOptIn", method: "GET",
    path: "/v1/messaging/opt-in", response: MessagingOptIn }),
  ten(ALL_ROLES, { id: "setMessagingOptIn", method: "PUT",
    path: "/v1/messaging/opt-in", body: MessagingOptInSet,
    response: MessagingOptIn }),
  ten(PAYROLL, { id: "getMessagingSettings", method: "GET",
    path: "/v1/messaging/settings", response: MessagingSettings }),
  ten(PAYROLL, { id: "putMessagingSettings", method: "PUT",
    path: "/v1/messaging/settings", body: MessagingSettingsPut,
    response: MessagingSettings }),
  ten(PAYROLL, { id: "listMessagingLog", method: "GET",
    path: "/v1/messaging/log", response: MessagingLog }),
  ten(PAYROLL, { id: "sendDemoMessage", method: "POST",
    path: "/v1/messaging/demo-send", body: MessagingDemoSend,
    response: MessagingLogEntry, status: 201 }),
];

const RequestParams = z.object({ id: Id });

/**
 * Removal on request (24dc): while the client's policy is off, raising
 * and deciding refuse with PRIVACY_REMOVAL_OFF (reads still answer). Anyone
 * may raise a request (a person for themselves; HR for anyone) and sees
 * their own; HR and the owner see all and decide.
 */
export const PRIVACY_ROUTES: readonly RouteDef[] = [
  ten(ALL_ROLES, { id: "getPrivacyRemovalSettings", method: "GET",
    path: "/v1/privacy/removal-settings",
    response: PrivacyRemovalSettings }),
  ten(ALL_ROLES, { id: "createPrivacyRemoval", method: "POST",
    path: "/v1/privacy/removals", body: PrivacyRemovalCreate,
    response: PrivacyRemovalRequest, status: 201 }),
  ten(ALL_ROLES, { id: "listPrivacyRemovals", method: "GET",
    path: "/v1/privacy/removals", response: PrivacyRemovalList }),
  ten(PAYROLL, { id: "decidePrivacyRemoval", method: "POST",
    path: "/v1/privacy/removals/{id}/decision", params: RequestParams,
    body: PrivacyRemovalDecide, response: PrivacyRemovalRequest }),
];
