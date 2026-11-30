// NEEDS NATIVE REVIEW: the Arabic labels are authored by Claude.
import { audit, defineModule, slice } from "../kernel/define";
import type { Area } from "../nav/types";
import { DED_TYPES, isCurrent } from "./model";
import {
  DEDBASIS_INITIAL,
  reduceDedBasis,
  type DedBasisAction,
  type DedBasisSlice,
} from "./state";

declare module "../demo/state" {
  interface DemoState extends DedBasisSlice {}
  interface ActionMap { dedbasis: DedBasisAction }
  interface SectionMap { dedbasis: true }
}

const TYPES: Record<DedBasisAction["type"], true> = {
  "dedbasis-policy": true };

/** Setup, Pay: what each deduction is taken from, beside pay settings. */
const AREAS: readonly Area[] = [
  { id: "setup.deduction-basis", section: "setup", group: "pay",
    label: { en: "Deduction basis", ar: "أساس الاستقطاع" },
    status: "live", archetype: "ST", roles: ["hr", "gm"], noIt: true,
    route: { section: "dedbasis" },
    keywords: "deduction basis basic gross net percentage fine penalty " +
      "loan instalment advance recovery taken from policy article 25" },
];

/**
 * Deduction basis (PAY-032): the company's policy for what each kind
 * of deduction is taken from (basic, gross or net before it), versioned,
 * with what it would take in the October run through the engine
 * (`payfx/dedbasis.ts`). The default keeps every deduction as it is.
 */
export default defineModule({
  id: "dedbasis",
  sections: ["dedbasis"],
  slices: () => [
    slice<DedBasisAction>({ id: "dedbasis", initial: DEDBASIS_INITIAL,
      types: TYPES, reduce: reduceDedBasis }),
  ],
  areas: () => [{ group: "dedbasis", areas: AREAS }],
  audit: () => [audit<DedBasisAction>(TYPES, (a, c) => {
    const set = DED_TYPES.filter((t) => !isCurrent(a.policy[t]))
      .map((t) => `${t}: ${a.policy[t].bps / 100}% of ` +
        `${a.policy[t].basis}`);
    return c.make("pay.deduction-basis-policy", "setup", { kind: "setting",
      id: "deduction-basis", label: "Deduction basis" }, `${c.who} saved ` +
      `version ${c.s.dedBasis.length + 1} of the deduction basis: ` +
      (set.length === 0 ? "every deduction keeps its current basis."
        : `${set.join("; ")}; the rest keep their current basis.`));
  })],
});
