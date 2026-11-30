import {
  DED_DEFAULT,
  dedIsOn,
  normalise,
  type DedPolicy,
} from "./model";

/**
 * Deduction basis (PAY-032): what a deduction is taken from, a company
 * policy per deduction type, versioned like the other pay settings
 * (newest last, nothing edited in place). Until a version is saved every
 * type is "current": the deduction is the fixed sum asked and the
 * headline figures are as before.
 */
export interface DedBasisVersion {
  version: number;
  by: string;
  on: string;
  policy: DedPolicy;
}

export interface DedBasisSlice { dedBasis: DedBasisVersion[] }

export type DedBasisAction = { type: "dedbasis-policy"; by: string;
  on: string; policy: DedPolicy };

export const DEDBASIS_INITIAL: DedBasisSlice = { dedBasis: [] };

export const dedPolicyOf = (s: Pick<DedBasisSlice, "dedBasis">)
  : DedPolicy => s.dedBasis.at(-1)?.policy ?? DED_DEFAULT;

export const dedBasisIsOn = (s: Pick<DedBasisSlice, "dedBasis">)
  : boolean => dedIsOn(dedPolicyOf(s));

export function reduceDedBasis<S extends DedBasisSlice>(s: S,
  a: DedBasisAction): S {
  switch (a.type) {
    case "dedbasis-policy":
      return { ...s, dedBasis: [...s.dedBasis, {
        version: s.dedBasis.length + 1, by: a.by, on: a.on,
        policy: normalise(a.policy) }] };
  }
}
