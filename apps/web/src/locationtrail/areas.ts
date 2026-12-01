// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import type { Area, AreaRoute } from "../nav/types";

const at = (...rest: string[]): AreaRoute => ({ section: "trail", rest });

/**
 * Continuous location punching (B6-2). The roles here are the rule the
 * pages themselves apply (model.ts `mayOpenPage` reads them):
 *
 *   setup   HR acts, the General manager reads
 *   people  HR and the General manager only (and each person's trail)
 *   me      the person's own consent and day trail
 *
 * The IT manager is in none of them. The areas are kept unlisted
 * ("planned") while the feature is off by default, so no panel,
 * search hit or golden-walk route of the default story changes; the
 * pages are opened by their links and guard the role themselves.
 */
export const AREAS: readonly Area[] = [
  { id: "time.location-trail", section: "time", group: "attendance",
    label: { en: "Location trails", ar: "مسارات الموقع" },
    status: "planned", archetype: "custom", roles: ["hr", "gm"],
    route: at("people"),
    keywords: "location punching field staff trail geofence consent" },
  { id: "time.location-trail-setup", section: "time",
    group: "attendance",
    label: { en: "Continuous location punching",
      ar: "تسجيل الموقع المستمر" },
    status: "planned", archetype: "custom", roles: ["hr", "gm"],
    route: at("setup"),
    keywords: "location punching switch retention privacy delete" },
  { id: "me.location-trail", section: "me", group: "mine",
    label: { en: "My location trail", ar: "مسار موقعي" },
    status: "planned", archetype: "custom",
    roles: ["hr", "gm", "manager", "employee"], route: at("me"),
    keywords: "location punching consent agree withdraw trail" },
];
