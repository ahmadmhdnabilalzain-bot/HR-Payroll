// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import type { Area, AreaRoute, NavCtx } from "../nav/types";
import { AGENT_MONTH } from "./source";
import { agentStatus } from "./state";

/**
 * Agent and broker commission (insurer module `commissions`): the
 * month's statements, the cancelled policies that give commission back,
 * and a report. HR prepares and books, the General manager signs off.
 * The IT manager has none of it (it shows pay).
 */
const HR_GM = ["hr", "gm"] as const;
const at = (...rest: string[]): AreaRoute =>
  ({ section: "commissions", rest });

/** The month's statements waiting for the General manager. */
const waiting = (c: NavCtx): number | null =>
  c.state.role !== "gm" ? null
    : agentStatus(c.state.agentMonths[AGENT_MONTH]) === "waiting" ? 1 : null;

export const AREAS: readonly Area[] = [
  { id: "commissions.statements", section: "pay", group: "changes",
    label: { en: "Agent commission", ar: "عمولات الوكلاء" },
    status: "live", archetype: "LF", roles: HR_GM,
    route: at("statements"), count: waiting,
    keywords: "commission statement agent broker intermediary premium " +
      "policy clawback cancelled carried forward sign off book" },
  { id: "commissions.clawbacks", section: "pay", group: "changes",
    label: { en: "Cancelled policies", ar: "الوثائق الملغاة" },
    status: "live", archetype: "LF", roles: HR_GM, route: at("clawbacks"),
    keywords: "clawback cancelled policy commission given back window " +
      "agent broker" },
  { id: "commissions.settings", section: "setup", group: "pay",
    label: { en: "Commission settings", ar: "إعدادات العمولات" },
    status: "live", archetype: "ST", roles: HR_GM, noIt: true,
    route: at("settings"),
    keywords: "commission settings clawback window days cancelled " +
      "policy agent broker setup" },
  { id: "commissions.report", section: "reports", group: "pay",
    label: { en: "Commission report", ar: "تقرير العمولات" },
    status: "live", archetype: "RP", roles: HR_GM, route: at("report"),
    blurb: "How much commission did each line of business earn for " +
      "agents and brokers, and how much was given back?",
    keywords: "commission report line of business motor medical " +
      "property travel agent broker" },
];
