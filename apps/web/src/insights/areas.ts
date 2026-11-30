// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import type { Area } from "../nav/types";

const OFFICE = ["hr", "gm", "manager"] as const;
const at = (...rest: string[]) => ({ section: "insights" as const, rest });

/**
 * The Insights pages, in Reports under "Insights", for HR and the
 * General manager only. The IT manager is outside (`noIt`, and the
 * view's own guard). None of them is in the golden walk and none adds
 * a figure to Home, Waiting for a decision or any pay screen.
 */
export const AREAS: readonly Area[] = [
  { id: "insights.website", section: "reports", group: "insights",
    label: { en: "Website insights", ar: "رؤى الموقع الإلكتروني" },
    status: "live", archetype: "custom", roles: OFFICE, noIt: true,
    route: at("website"),
    blurb: "Visits, visitors, sources and top pages of the company's " +
      "own website.",
    keywords: "insights website web traffic visits visitors unique " +
      "sources pages devices countries trend weeks careers site " +
      "analytics demo csv" },
  { id: "insights.social", section: "reports", group: "insights",
    label: { en: "Social media insights", ar: "رؤى وسائل التواصل" },
    status: "live", archetype: "custom", roles: OFFICE, noIt: true,
    route: at("social"),
    blurb: "Followers, posts, reach and engagement on the company's " +
      "own social accounts.",
    keywords: "insights social media followers posts reach engagement " +
      "rate linkedin instagram tiktok snapchat x top posts platform " +
      "demo csv" },
  { id: "insights.import", section: "reports", group: "insights",
    label: { en: "Import insights data", ar: "استيراد بيانات الرؤى" },
    status: "live", archetype: "custom", roles: OFFICE, noIt: true,
    route: at("import"),
    blurb: "Bring in figures from the company's own accounts with a " +
      "CSV file, or use the demo source.",
    keywords: "insights import csv upload dry run sample demo source " +
      "company owned accounts saved imports log clear" },
];
