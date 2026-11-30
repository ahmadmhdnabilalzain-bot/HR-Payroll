import type { Area, AreaRoute } from "../../nav/types";

// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
const HR_GM = ["hr", "gm"] as const;
const rep = (id: string): AreaRoute => ({ section: "reports", rest: [id] });

/** The three builder pages. They stay out of every list (nav, palette,
 * search, the catalogue) while the setting is OFF: see gate-on.ts. */
export const AREAS: readonly Area[] = [
  { id: "reports.builder", section: "reports", group: "analysis",
    label: { en: "Report builder", ar: "منشئ التقارير" },
    status: "live", archetype: "RP", roles: HR_GM, route: rep("builder"),
    keywords: "REP-018 report builder custom report dataset columns " +
      "filter group sort totals saved view share download" },
  { id: "reports.feed", section: "reports", group: "analysis",
    label: { en: "BI feed", ar: "تغذية البيانات" },
    status: "live", archetype: "RP", roles: HR_GM, route: rep("feed"),
    keywords: "REP-020 bi feed power bi tableau spreadsheet token " +
      "connect odata json export dataset" },
  { id: "reports.statutory", section: "reports", group: "analysis",
    label: { en: "Statutory layouts", ar: "النماذج النظامية" },
    status: "live", archetype: "RP", roles: HR_GM,
    route: rep("statutory"),
    keywords: "REP-021 statutory templates layouts forms fill own " +
      "records return" },
];
