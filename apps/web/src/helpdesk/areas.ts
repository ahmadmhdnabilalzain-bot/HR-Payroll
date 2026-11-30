// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import { meOf } from "../payrun/flow/view";
import type { Area, AreaRoute, NavCtx } from "../nav/types";
import { waitingFor } from "./work";

const AGENTS = ["hr", "gm", "it"] as const;
const at = (...rest: string[]): AreaRoute => ({ section: "helpdesk", rest });

const mineCount = (c: NavCtx): number | null => {
  const n = waitingFor(c.data, c.state, meOf(c.data, c.state)).mine.length;
  return n === 0 ? null : n;
};

/**
 * The service desk, under the Service group of the pay section: an
 * overview, the tickets, a way in for e-mail and web-form tickets,
 * help articles, site visits, reports and one Setup page for queues and
 * SLA. "My requests" is for everyone (the staff variant of the same
 * engine). The counts are this person's own open tickets; none of these
 * ids is a decision in the approvals inbox, so "Waiting for a decision"
 * never moves.
 */
export const AREAS: readonly Area[] = [
  { id: "helpdesk.overview", section: "pay", group: "service",
    label: { en: "Service desk", ar: "مكتب الخدمة" },
    status: "live", archetype: "custom", roles: AGENTS, route: at(),
    keywords: "service desk helpdesk tickets support queue sla " +
      "customer service مكتب الخدمة تذاكر دعم" },
  { id: "helpdesk.tickets", section: "pay", group: "service",
    label: { en: "Tickets", ar: "التذاكر" },
    status: "live", archetype: "LF", roles: AGENTS, route: at("tickets"),
    count: mineCount, keywords: "tickets cases queue assign priority " +
      "reply note escalate satisfaction تذاكر طابور أولوية تصعيد" },
  { id: "helpdesk.intake", section: "pay", group: "service",
    label: { en: "Add a ticket", ar: "إضافة تذكرة" },
    status: "live", archetype: "custom", roles: AGENTS,
    route: at("intake"), keywords: "new ticket e-mail web form manual " +
      "paste intake بريد نموذج إضافة" },
  { id: "helpdesk.articles", section: "pay", group: "service",
    label: { en: "Help articles", ar: "مقالات المساعدة" },
    status: "live", archetype: "LF", route: at("articles"),
    keywords: "knowledge base articles help answers how to " +
      "قاعدة المعرفة مقالات مساعدة" },
  { id: "helpdesk.visits", section: "pay", group: "service",
    label: { en: "Site visits", ar: "زيارات المواقع" },
    status: "live", archetype: "LF", roles: AGENTS, route: at("visits"),
    keywords: "site visit field engineer book branch زيارة موقع" },
  { id: "helpdesk.reports", section: "pay", group: "service",
    label: { en: "Service reports", ar: "تقارير الخدمة" },
    status: "live", archetype: "RP", roles: AGENTS, route: at("reports"),
    keywords: "service reports backlog sla met first response time " +
      "satisfaction تقارير الخدمة التراكم الرد الأول الرضا",
    blurb: "Are tickets answered and solved within the service limits?" },
  { id: "helpdesk.my", section: "me", group: "mine",
    label: { en: "My requests", ar: "طلباتي" },
    status: "live", archetype: "LF", route: at("my"),
    keywords: "my requests it help hr help ask for help ticket laptop " +
      "طلباتي مساعدة تقنية الموارد البشرية" },
  { id: "setup.helpdesk", section: "setup", group: "data",
    label: { en: "Queues and SLA", ar: "الطوابير ومهل الخدمة" },
    status: "live", archetype: "ST", roles: ["hr", "gm"], noIt: true,
    route: at("setup"), keywords: "queues sla service limits working " +
      "hours canned replies routing assignment طوابير مهل الخدمة ردود" },
];
