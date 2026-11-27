// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import { askTasks } from "../../asks/model";
import type { Area, NavCtx } from "../types";

const HR_GM = ["hr", "gm"] as const;
const EVERYONE = ["hr", "gm", "manager", "employee", "it"] as const;

/** Requests waiting for the viewer's own sign-off or answer. */
const forMe = (c: NavCtx): number => askTasks(c.data, c.state).length;

/**
 * The request catalogue (owner's verdict, items 10 to 11b): one entry
 * point for every letter and request, the who-signs table and the
 * templates under Setup.
 */
export const AREAS: readonly Area[] = [
  { id: "me.ask", section: "me", group: "mine",
    label: { en: "Request something", ar: "اطلب شيئاً" }, status: "live",
    archetype: "custom", roles: EVERYONE,
    route: { section: "me", rest: ["ask"] }, count: forMe,
    keywords: "request letter salary certificate bank letter visa " +
      "embassy noc no objection experience employment proof address " +
      "access role change catalogue" },
  { id: "setup.who-signs", section: "setup", group: "access",
    label: { en: "Who signs what", ar: "من يوقّع ماذا" }, status: "live",
    archetype: "LF", roles: HR_GM, noIt: true,
    route: { section: "setup", rest: ["who-signs"] },
    keywords: "who signs what signing authority chain steps delegate " +
      "away turnaround owner informed" },
  { id: "setup.request-templates", section: "setup", group: "people",
    label: { en: "Request templates", ar: "قوالب الطلبات" },
    status: "live", archetype: "LF", roles: HR_GM, noIt: true,
    route: { section: "setup", rest: ["request-templates"] },
    keywords: "template letter create edit duplicate publish " +
      "placeholder preview letterhead" },
];
