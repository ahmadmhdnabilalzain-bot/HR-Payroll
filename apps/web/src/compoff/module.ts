// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import { personFor } from "../demo/time-off";
import { audit, defineModule, slice } from "../kernel/define";
import type { Area } from "../nav/types";
import { compOffAudit } from "./audit";
import { waitingFor } from "./source";
import {
  COMPOFF_ACTIONS,
  COMPOFF_INITIAL,
  reduceCompOff,
  type CompOffAction,
  type CompOffSlice,
} from "./state";

declare module "../demo/state" {
  interface DemoState extends CompOffSlice {}
  interface ActionMap { compoff: CompOffAction }
  interface SectionMap { compoff: true }
}

const TYPES = Object.fromEntries(COMPOFF_ACTIONS.map((t) => [t, true])) as
  Record<CompOffAction["type"], true>;

/**
 * Compensatory off (comp-off): days off earned from the punches of a
 * holiday or a rest day, with an expiry date after which a day lapses,
 * and a request that a manager signs off or declines. The ledger is a
 * register of days off: it changes no pay and no annual leave balance,
 * and it is kept apart from the older sample register under Comp-off
 * days. It owns the section `#/compoff`.
 */
const AREAS: readonly Area[] = [
  { id: "time.comp-off-ledger", section: "time", group: "leave",
    label: { en: "Comp-off ledger", ar: "سجل التعويض" }, status: "live",
    archetype: "custom", roles: ["hr", "gm", "manager"],
    route: { section: "compoff" },
    count: (c) => {
      const n = waitingFor(c.data, c.state, personFor(c.data,
        c.state.role)).length;
      return n === 0 ? null : n;
    },
    keywords: "comp-off compensatory time off earned holiday rest day " +
      "worked expiry lapse grant request sign off balance punches" },
  { id: "me.comp-off", section: "me", group: "mine",
    label: { en: "My comp-off", ar: "تعويضي" }, status: "live",
    archetype: "custom", roles: ["employee", "manager"],
    route: { section: "compoff" },
    keywords: "my comp-off compensatory day off earned holiday rest day " +
      "balance expiry ask request" },
];

export default defineModule({
  id: "compoff",
  sections: ["compoff"],
  slices: () => [
    slice<CompOffAction>({ id: "compoff", initial: COMPOFF_INITIAL,
      types: TYPES, reduce: reduceCompOff }),
  ],
  areas: () => [{ group: "compoff", areas: AREAS }],
  audit: () => [audit<CompOffAction>(TYPES, (a, c) => compOffAudit(a, c))],
});
