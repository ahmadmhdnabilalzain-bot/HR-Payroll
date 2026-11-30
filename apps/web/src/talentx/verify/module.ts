import { audit, defineModule, slice } from "../../kernel/define";
import { AREAS } from "./areas";
import { verifyAudit } from "./audit";
import {
  reduceBgCheck,
  BGCHECK_INITIAL,
  BGCHECK_TYPES,
  type BgCheckAction,
  type BgCheckSlice,
} from "./state";

declare module "../../demo/state" {
  interface DemoState extends BgCheckSlice {}
  interface ActionMap { bgcheck: BgCheckAction }
  interface SectionMap { "talent-verify": true }
}

/**
 * Background checks (LEDGER 24dm, talent extra `verify`): a case record
 * per candidate with consent, a document checklist, a labelled Demo
 * provider, a decision and the General manager's sign-off of a hold.
 * Off by default. The client's own checklist: no regulator, no legal
 * claim, no live provider call.
 */
export default defineModule({
  id: "talentx-verify",
  title: "Background checks",
  sections: ["talent-verify"],
  slices: () => [
    slice<BgCheckAction>({ id: "bgcheck", initial: BGCHECK_INITIAL,
      types: BGCHECK_TYPES, reduce: reduceBgCheck }),
  ],
  areas: () => [{ group: "talentx-verify", areas: AREAS }],
  audit: () => [audit<BgCheckAction>(BGCHECK_TYPES, (a, c) =>
    verifyAudit(a, c))],
});
