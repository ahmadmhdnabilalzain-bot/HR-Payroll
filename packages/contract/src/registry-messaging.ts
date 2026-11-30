import type { z } from "zod";
import * as messaging from "./messaging-channel";
import * as privacy from "./privacy-removal";

/** Messaging channel and removal on request (OpenAPI components). */
const NAMES: readonly [Record<string, unknown>, readonly string[]][] = [
  [messaging, ["MessagingOptIn", "MessagingOptInSet", "MessagingSettings",
    "MessagingSettingsPut", "MessagingDemoSend", "MessagingLogEntry",
    "MessagingLog"]],
  [privacy, ["PrivacyRemovalSettings", "PrivacyRemovalCreate",
    "PrivacyRemovalDecide", "PrivacyRemovalReport", "PrivacyRemovalRequest",
    "PrivacyRemovalList"]],
];

export const MESSAGING_PRIVACY_SCHEMAS: Readonly<Record<string,
  z.ZodType>> = Object.fromEntries(NAMES.flatMap(([mod, names]) =>
  names.map((n) => {
    const s = mod[n];
    if (s === undefined) throw new Error(`no schema ${n}`);
    return [n, s as z.ZodType];
  })));
