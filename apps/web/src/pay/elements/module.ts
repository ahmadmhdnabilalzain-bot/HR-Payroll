import { audit, defineModule, slice } from "../../kernel/define";
import { AREAS as EL_AREAS } from "./areas";
import { elementsAudit } from "./audit";
import { EL_INITIAL, type ElSlice } from "./model";
import { EL_ACTIONS, reduceElements, type ElAction } from "./state";

declare module "../../demo/state" {
  interface DemoState extends ElSlice {}
  interface ActionMap { payelements: ElAction }
  interface SectionMap { payelements: true }
}

const TYPES = Object.fromEntries(EL_ACTIONS.map((t) => [t, true])) as
  Record<ElAction["type"], true>;

/**
 * Recurring, unit-based and formula pay elements, and contribution
 * lines by days worked (LEDGER 24da, gaps 28 and 31). It owns the
 * section `#/payelements`. Both switches are off by default, so the
 * month's run and every headline figure are unchanged until a client
 * turns one on.
 */
export default defineModule({
  id: "pay-elements",
  title: "Recurring and unit pay",
  sections: ["payelements"],
  slices: () => [
    slice<ElAction>({ id: "payelements", initial: EL_INITIAL,
      types: TYPES, reduce: reduceElements }),
  ],
  areas: () => [{ group: "payelements", areas: EL_AREAS }],
  audit: () => [audit<ElAction>(TYPES, (a, c) => elementsAudit(a, c))],
});
