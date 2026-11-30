// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import type { Area } from "../nav/types";

/**
 * Three pages: the channel's Setup and its delivery log (HR and the
 * General manager, never the IT manager), and each person's own opt-in
 * under Me. Setup sits with the other connections.
 */
export const AREAS: readonly Area[] = [
  { id: "setup.messaging", section: "setup", group: "connections",
    label: { en: "Messaging channel", ar: "قناة المراسلة" },
    status: "live", archetype: "custom", roles: ["hr", "gm"], noIt: true,
    route: { section: "messaging", rest: ["setup"] },
    keywords: "messaging channel notices payslip locked pdf link phone " +
      "demo channel test notice opt in consent password" },
  { id: "setup.messaging-log", section: "setup", group: "connections",
    label: { en: "Message delivery log", ar: "سجل تسليم الرسائل" },
    status: "live", archetype: "custom", roles: ["hr", "gm"], noIt: true,
    route: { section: "messaging", rest: ["log"] },
    keywords: "message delivery log queued delivered failed consent " +
      "record notices phone status" },
  { id: "me.messaging", section: "me", group: "mine",
    label: { en: "Message notices", ar: "إشعارات الرسائل" },
    status: "live", archetype: "custom", route: { section: "messaging" },
    keywords: "message notices phone payslip bot locked pdf password " +
      "turn on turn off opt in consent" },
];
