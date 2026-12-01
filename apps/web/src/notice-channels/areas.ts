// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import type { Area } from "../nav/types";

/**
 * Three pages: the setup (the switch, routing and quiet hours, and the
 * sending of a test notice or a sign-off request), the delivery log
 * (HR and the General manager, never the IT manager), and each person's
 * own opt-in under Me. Setup sits with the other connections.
 */
export const AREAS: readonly Area[] = [
  { id: "setup.notice-channels", section: "setup", group: "connections",
    label: { en: "Chat and messaging notices", ar: "إشعارات الدردشة والرسائل" },
    status: "live", archetype: "custom", roles: ["hr", "gm"], noIt: true,
    route: { section: "notice-channels", rest: ["setup"] },
    keywords: "chat messaging notices sign off decline reply chat tool " +
      "messaging app sms demo connector quiet hours routing switch " +
      "reminder leave decision" },
  { id: "setup.notice-channels-log", section: "setup", group: "connections",
    label: { en: "Notice delivery log", ar: "سجل تسليم الإشعارات" },
    status: "live", archetype: "custom", roles: ["hr", "gm"], noIt: true,
    route: { section: "notice-channels", rest: ["log"] },
    keywords: "notice delivery log held queued delivered failed replies " +
      "consent record chat messaging sms" },
  { id: "me.notice-channels", section: "me", group: "mine",
    label: { en: "Chat and message notices", ar: "إشعارات الدردشة والرسائل" },
    status: "live", archetype: "custom",
    route: { section: "notice-channels" },
    keywords: "chat messaging sms notices quiet hours turn on turn off " +
      "consent own phone sign off reply" },
];
