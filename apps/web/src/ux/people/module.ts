// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import { audit, defineModule, slice } from "../../kernel/define";
import type { Area } from "../../nav/types";
import { uxPeopleAudit } from "./audit";
import { UXPEOPLE_INITIAL, type UxPeopleSlice } from "./model";
import {
  UXPEOPLE_ACTIONS,
  reduceUxPeople,
  type UxPeopleAction,
} from "./state";

declare module "../../demo/state" {
  interface DemoState extends UxPeopleSlice {}
  interface ActionMap { uxpeople: UxPeopleAction }
  interface SectionMap { uxpeople: true }
}

const TYPES = Object.fromEntries(UXPEOPLE_ACTIONS.map((t) => [t, true])) as
  Record<UxPeopleAction["type"], true>;

/**
 * People ideas (LEDGER 24n): delegating inside who-signs authority
 * (mounted on the routing page), onion profiles (mounted on the profile)
 * and empathetic mode (this page, and the Home and recognition filters).
 * Nothing here is an approval, so "Waiting for a decision" never moves.
 */
const AREAS: readonly Area[] = [
  { id: "uxpeople.care", section: "people", group: "team",
    label: { en: "People care", ar: "رعاية الأشخاص" },
    status: "live", archetype: "custom", roles: ["hr", "gm"], noIt: true,
    route: { section: "uxpeople" },
    keywords: "empathetic mode celebrations birthday anniversary " +
      "bereavement hospital redundancy hold back kind wording" },
];

export default defineModule({
  id: "uxpeople",
  sections: ["uxpeople"],
  slices: () => [
    slice<UxPeopleAction>({ id: "uxpeople", initial: UXPEOPLE_INITIAL,
      types: TYPES, reduce: reduceUxPeople }),
  ],
  areas: () => [{ group: "uxpeople", areas: AREAS }],
  audit: () => [audit<UxPeopleAction>(TYPES, (a, c) =>
    uxPeopleAudit(a, c))],
});
