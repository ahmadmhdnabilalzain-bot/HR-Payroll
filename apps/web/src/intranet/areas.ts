// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import type { Area } from "../nav/types";

/** News, pages and the directory sit under Me for everyone; HR and the
 * General manager also find the writing desk under People. */
export const AREAS: readonly Area[] = [
  { id: "me.net-news", section: "me", group: "mine",
    label: { en: "Company news", ar: "أخبار الشركة" }, status: "live",
    archetype: "custom", route: { section: "intranet" },
    keywords: "news company announcement intranet pinned read أخبار" },
  { id: "me.net-pages", section: "me", group: "mine",
    label: { en: "Intranet pages", ar: "صفحات الإنترانت" },
    status: "live", archetype: "custom",
    route: { section: "intranet", rest: ["pages"] },
    keywords: "intranet pages handbook menu wiki صفحات" },
  { id: "me.net-directory", section: "me", group: "mine",
    label: { en: "People directory", ar: "دليل الموظفين" },
    status: "live", archetype: "custom",
    route: { section: "intranet", rest: ["directory"] },
    keywords: "directory phonebook colleague email phone search دليل" },
  { id: "people.net-manage", section: "people", group: "team",
    label: { en: "News and pages", ar: "الأخبار والصفحات" },
    status: "live", archetype: "custom", roles: ["hr", "gm"],
    route: { section: "intranet", rest: ["manage"] },
    keywords: "write news publish intranet page version history" },
];
