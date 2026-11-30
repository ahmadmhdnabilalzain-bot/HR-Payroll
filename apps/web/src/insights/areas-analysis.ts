// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import type { Area } from "../nav/types";

const OFFICE = ["hr", "gm", "manager"] as const;
const at = (tab: string) => ({ section: "insights" as const,
  rest: ["analysis", tab] });

/**
 * The five analysis pages, in Reports under "Insights": where visitors
 * come from, campaigns, the hiring funnel, pages and posts, and two
 * periods side by side. Same seats and rules as the dashboards.
 */
export const AREAS_ANALYSIS: readonly Area[] = [
  { id: "insights.acquisition", section: "reports", group: "insights",
    label: { en: "Where visitors come from", ar: "من أين يأتي الزوار" },
    status: "live", archetype: "custom", roles: OFFICE, noIt: true,
    route: at("acquisition"),
    blurb: "Visits and applications by traffic source, with the " +
      "change on the period before.",
    keywords: "insights analysis acquisition traffic source visits " +
      "visitors applications conversion rate previous period change " +
      "search direct email referral social" },
  { id: "insights.campaigns", section: "reports", group: "insights",
    label: { en: "Campaign insights", ar: "رؤى الحملات" },
    status: "live", archetype: "custom", roles: OFFICE, noIt: true,
    route: at("campaigns"),
    blurb: "Website and social media figures side by side, by " +
      "campaign.",
    keywords: "insights analysis campaigns campaign website social " +
      "visits applications reach engagements boosted spend no campaign" },
  { id: "insights.funnel", section: "reports", group: "insights",
    label: { en: "Hiring funnel", ar: "قمع التوظيف" },
    status: "live", archetype: "custom", roles: OFFICE, noIt: true,
    route: at("funnel"),
    blurb: "From visits to the careers pages, a job page and an " +
      "application, and where people drop away.",
    keywords: "insights analysis funnel careers job page applications " +
      "drop off step rate reach engagements follower gain" },
  { id: "insights.content", section: "reports", group: "insights",
    label: { en: "Pages and posts", ar: "الصفحات والمنشورات" },
    status: "live", archetype: "custom", roles: OFFICE, noIt: true,
    route: at("content"),
    blurb: "Every website page and every titled social post, ranked.",
    keywords: "insights analysis content pages posts ranking top " +
      "platform sort reach engagements rate" },
  { id: "insights.compare", section: "reports", group: "insights",
    label: { en: "Compare two periods", ar: "مقارنة فترتين" },
    status: "live", archetype: "custom", roles: OFFICE, noIt: true,
    route: at("compare"),
    blurb: "The last week or four weeks against the period before, " +
      "for the website and social media.",
    keywords: "insights analysis compare period week four weeks " +
      "against before change percent website social follower" },
];
