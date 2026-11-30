// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import { meOf } from "../payrun/flow/view";
import type { Area, NavCtx } from "../nav/types";
import { mayView, seatOfState } from "./access";
import { waitingFor } from "./work";

const ROLES = ["hr", "gm", "manager"] as const;
const OFFICE = ["hr", "gm"] as const;
const at = (...rest: string[]) => ({ section: "contracts" as const, rest });

/** This person's own number: sign-off steps waiting for them and
 * reminders due on contracts they own. Never a decision in the approvals
 * inbox, so "Waiting for a decision" does not move. */
const waiting = (c: NavCtx): number | null => {
  if (!mayView(seatOfState(c.state))) return null;
  const w = waitingFor(c.data, c.state, meOf(c.data, c.state));
  const n = w.signoffs.length + w.reminders.length;
  return n === 0 ? null : n;
};

/**
 * Contracts, under Operations in its own group: the overview with the
 * expiry and renewal tiles, the register, obligations, the template and
 * clause library, and one Setup page for the reminder lead times. HR and
 * the General manager work here; a line manager reads their own. The IT
 * manager, employees and the chairman's board see no contracts.
 */
export const AREAS: readonly Area[] = [
  { id: "contracts.overview", section: "time", group: "contracts",
    label: { en: "Contracts overview", ar: "نظرة عامة على العقود" },
    status: "live", archetype: "custom", roles: ROLES, noIt: true,
    route: at(), count: waiting,
    keywords: "contracts overview expiring expired renewal calendar " +
      "sign off obligations عقود تجديد انتهاء" },
  { id: "contracts.register", section: "time", group: "contracts",
    label: { en: "Contract register", ar: "سجل العقود" },
    status: "live", archetype: "custom", roles: ROLES, noIt: true,
    route: at("register"),
    keywords: "contract register agreements customer supplier lease " +
      "service employee reference party owner عقد اتفاقية سجل" },
  { id: "contracts.obligations", section: "time", group: "contracts",
    label: { en: "Contract obligations", ar: "التزامات العقود" },
    status: "live", archetype: "custom", roles: ROLES, noIt: true,
    route: at("obligations"),
    keywords: "contract obligations milestones due overdue owner " +
      "التزامات مواعيد استحقاق" },
  { id: "contracts.library", section: "time", group: "contracts",
    label: { en: "Templates and clauses", ar: "النماذج والبنود" },
    status: "live", archetype: "custom", roles: OFFICE, noIt: true,
    route: at("library"),
    keywords: "contract templates clauses library wording drafting " +
      "starting point lawyer نماذج بنود صياغة" },
  { id: "contracts.setup", section: "setup", group: "data",
    label: { en: "Contract reminders", ar: "تذكيرات العقود" },
    status: "live", archetype: "custom", roles: OFFICE, noIt: true,
    route: at("setup"),
    keywords: "contract reminders lead days notice owner role setup " +
      "تذكير عقود إعداد" },
];
