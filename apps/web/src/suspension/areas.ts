// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import type { Area } from "../nav/types";
import { personFor } from "../demo/time-off";
import { waitingCount } from "./feeds";

/** Suspension: HR and the General manager open the list; a person reads
 * their own status under "Me". The IT manager has none of it. */
export const AREAS: readonly Area[] = [
  { id: "people.suspension", section: "people", group: "checks",
    label: { en: "Suspension", ar: "الإيقاف عن العمل" }, status: "live",
    archetype: "custom", roles: ["hr", "gm"], noIt: true,
    route: { section: "suspension" },
    count: (c) => waitingCount(c.data, c.state),
    keywords: "suspension suspended suspend investigation pay hold " +
      "half pay unpaid lift review" },
  { id: "setup.suspension", section: "setup", group: "people",
    label: { en: "Suspension pay policy", ar: "سياسة راتب الإيقاف" },
    status: "live", archetype: "ST", roles: ["hr", "gm"], noIt: true,
    route: { section: "suspension", rest: ["settings"] },
    keywords: "suspension pay policy full half unpaid hold" },
  { id: "me.suspension", section: "me", group: "mine",
    label: { en: "My suspension status", ar: "حالة إيقافي" },
    status: "live", archetype: "custom", roles: ["employee", "manager"],
    route: (c) => ({ section: "suspension", rest: ["person",
      personFor(c.data, c.state.role)] }),
    keywords: "my suspension status suspended" },
];
