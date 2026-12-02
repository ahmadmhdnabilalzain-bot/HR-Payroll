import type { Area } from "../types";

const IT = ["hr", "gm"] as const;

/**
 * WP9: access, connections and data (navigation map, section 7). The
 * demo has no IT role, so the HR manager and the General manager see
 * these (they hold access.manage and access.review in the data).
 */
const area = (id: string, group: string, en: string, archetype: Area[
  "archetype"], rest: string[], keywords: string): Area => ({ id,
  section: "setup", group, label: { en, ar: en }, status: "live",
  archetype, roles: IT, route: { section: "setup", rest }, keywords });

export const AREAS: readonly Area[] = [
  area("setup.users", "access", "Users and roles", "LF",
    ["access", "users"], "S20 people sign in account login permission"),
  area("setup.roles", "access", "Roles", "LF", ["access", "roles"],
    "S20 role permissions admin"),
  area("setup.who", "access", "Permissions", "LF", ["access", "who"],
    "S20 who can do what matrix permissions approve"),
  area("setup.rules", "access", "Sign-off rules", "ST",
    ["access", "rules"], "S21 approval rules limits expense maker checker"),
  area("setup.separation", "access", "Duties kept apart", "ST",
    ["access", "separation"], "S22 sod conflict four eyes"),
  area("setup.signin", "access", "Sign-in", "ST",
    ["access", "sign-in"], "S23 sign-in second step sso mfa two factor " +
      "password"),
  // HR and the General manager only: the IT seat is refused by URL.
  { ...area("setup.sso", "access", "Single sign-on", "ST",
    ["access", "sso"], "S23 sso single sign on company account identity " +
      "provider demo"), roles: ["hr", "gm"], noIt: true },
  area("setup.review", "access", "Access review", "LF",
    ["access", "review"], "S24 recertify audit sign off"),
  area("setup.keys", "connections", "API keys", "LF",
    ["connections", "keys"], "S30 api token integration"),
  // The webhook pages are for HR and the General manager only (see
  // setup/access/hookGate.ts), so the area is not listed for other seats.
  { ...area("setup.hooks", "connections", "Webhooks", "LF",
    ["connections", "hooks"], "S31 events delivery"), roles: ["hr", "gm"],
    noIt: true },
  // NEEDS NATIVE REVIEW: the Arabic labels of the C4 webhook pages are new.
  // Both sit behind the Webhooks switch (feature-switch/mirror.ts).
  { id: "setup.hook-events", section: "setup", group: "connections",
    label: { en: "Event types", ar: "أنواع الأحداث" }, status: "live",
    archetype: "LF", roles: ["hr", "gm"],
    route: { section: "setup", rest: ["connections", "events"] },
    keywords: "S31 webhook events types signed delivery demo pay run " +
      "signed off" },
  { id: "setup.hook-add", section: "setup", group: "connections",
    label: { en: "Add endpoint", ar: "إضافة نقطة استقبال" }, status: "live",
    archetype: "ST", roles: ["hr", "gm"],
    route: { section: "setup", rest: ["connections", "hooks", "new"] },
    keywords: "S31 webhook endpoint add url events secret demo" },
  area("setup.import", "data", "Data import", "SF", ["data", "import"],
    "S37 current system cut-over migrate csv upload"),
  area("setup.location", "data", "Data location", "LF",
    ["data", "location"], "S39 data location export residency backup security"),
];
