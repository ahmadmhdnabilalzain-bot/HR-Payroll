import type { Area } from "../types";

/** PLT-012: Teams and Slack action cards. HR and the General manager
 * edit; the IT manager reads. A demo webhook: nothing is posted. */
export const AREAS: readonly Area[] = [
  { id: "setup.chat-cards", section: "setup", group: "data",
    label: { en: "Chat cards", ar: "بطاقات الدردشة" }, status: "live",
    archetype: "ST", roles: ["hr", "gm"],
    route: { section: "notify-cards" },
    keywords: "teams slack chat cards webhook sign off decline decision " +
      "notify بطاقات تيمز سلاك" },
];
