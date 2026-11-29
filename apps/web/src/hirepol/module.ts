// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import { audit, defineModule, slice } from "../kernel/define";
import type { Area } from "../nav/types";
import { hirePolAudit } from "./audit";
import { HIREPOL_INITIAL, type HirePolSlice } from "./model";
import {
  HIREPOL_ACTIONS,
  reduceHirePol,
  type HirePolAction,
} from "./state";
import { hirePolTasks, toCheck } from "./work";

declare module "../demo/state" {
  interface DemoState extends HirePolSlice {}
  interface ActionMap { hirepol: HirePolAction }
  interface SectionMap { hirepol: true }
}

const TYPES = Object.fromEntries(HIREPOL_ACTIONS.map((t) => [t, true])) as
  Record<HirePolAction["type"], true>;

/**
 * The client's hiring settings (LEDGER 24cf): the job-description
 * library, who signs off a request, and whether a post draft names the
 * nationality asked; and the Finance seat's check of a request when
 * the client's chain has that step. The request itself stays in
 * people/hiring.
 */
const AREAS: readonly Area[] = [
  { id: "people.hiring-setup", section: "people", group: "hiring",
    label: { en: "Hiring setup", ar: "إعداد التوظيف" }, status: "live",
    archetype: "custom", roles: ["hr", "gm"], route: { section: "hirepol" },
    keywords: "hiring setup job description template library who signs " +
      "off a hiring request chain nationality post draft requisition" },
  { id: "hirepol.check", section: "people", group: "hiring",
    label: { en: "Hiring requests to check", ar: "طلبات توظيف للمراجعة" },
    status: "live", archetype: "custom", roles: ["hr", "gm"],
    route: { section: "hirepol", rest: ["check"] },
    count: (c) => {
      const n = toCheck(c.data, c.state).length;
      return n === 0 ? null : n;
    },
    keywords: "hiring request finance check cost package budget" },
];

export default defineModule({
  id: "hirepol",
  sections: ["hirepol"],
  slices: () => [
    slice<HirePolAction>({ id: "hirepol", initial: HIREPOL_INITIAL,
      types: TYPES, reduce: reduceHirePol }),
  ],
  areas: () => [{ group: "hirepol", areas: AREAS }],
  audit: () => [audit<HirePolAction>(TYPES, (a, c) => hirePolAudit(a, c))],
  tasks: () => [{ id: "hirepol", provide: (d, s) => hirePolTasks(d, s) }],
});
