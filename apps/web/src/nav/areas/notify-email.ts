// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import type { Area } from "../types";

/**
 * PLT-007: e-mail notifications. Setup is read by IT as well (no pay
 * is shown); the personal pages are for every seat.
 */
export const AREAS: readonly Area[] = [
  { id: "setup.notify-email", section: "setup", group: "connections",
    label: { en: "E-mail notifications", ar: "إشعارات البريد الإلكتروني" },
    status: "live", archetype: "ST", roles: ["hr", "gm", "it"],
    route: { section: "notify-email", rest: ["settings"] },
    keywords: "PLT-007 email mail notices templates delivery log demo " +
      "mailbox بريد إشعارات" },
  { id: "me.notify-email", section: "me", group: "mine",
    label: { en: "My notifications", ar: "إشعاراتي" }, status: "live",
    archetype: "ST", route: { section: "notify-email", rest: ["mine"] },
    keywords: "email notices opt in language quiet hours بريد إشعارات" },
  { id: "me.demo-mailbox", section: "me", group: "mine",
    label: { en: "Demo mailbox", ar: "صندوق البريد التجريبي" },
    status: "live", archetype: "LF", demoOnly: true,
    route: { section: "notify-email", rest: ["mailbox"] },
    keywords: "demo mailbox inbox email received صندوق بريد" },
];
