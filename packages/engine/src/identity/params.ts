import { IDENTITY_PACKS } from "../rules/identity-pack";
import { requireParam } from "../rules/select";
import { selectPack } from "../rules/select";
import type { RulePack } from "../rules/types";

export interface IdentityParams {
  maxTokenAgeSeconds: number;
  skew: { min: number; max: number; def: number };
  oidcMfaValues: string[];
  samlMfaValues: string[];
  samlEmailAttributes: string[];
  samlNameAttributes: string[];
  samlGroupAttributes: string[];
  samlGroupOverageAttributes: string[];
  oidcGroupClaims: string[];
  oidcGroupOverageFlag: string;
}

/** The date the default parameters are read at (pack is open ended). */
const DEFAULT_ON = "2026-11-30";

function list(pack: RulePack, key: string): string[] {
  return String(requireParam(pack, key).value).split(",")
    .map((s) => s.trim()).filter((s) => s !== "");
}

function num(pack: RulePack, key: string): number {
  return Number(requireParam(pack, key).value);
}

export function identityParams(packs: readonly RulePack[] | undefined,
  on: string): IdentityParams {
  const pack = selectPack(packs ?? IDENTITY_PACKS, on);
  return {
    maxTokenAgeSeconds: num(pack, "maxTokenAgeSeconds"),
    skew: { min: num(pack, "skewMinSeconds"),
      max: num(pack, "skewMaxSeconds"),
      def: num(pack, "skewDefaultSeconds") },
    oidcMfaValues: list(pack, "oidcMfaValues"),
    samlMfaValues: list(pack, "samlMfaValues"),
    samlEmailAttributes: list(pack, "samlEmailAttributes"),
    samlNameAttributes: list(pack, "samlNameAttributes"),
    samlGroupAttributes: list(pack, "samlGroupAttributes"),
    samlGroupOverageAttributes: list(pack, "samlGroupOverageAttributes"),
    oidcGroupClaims: list(pack, "oidcGroupClaims"),
    oidcGroupOverageFlag: String(
      requireParam(pack, "oidcGroupOverageFlag").value),
  };
}

export const DEFAULT_IDENTITY_PARAMS: IdentityParams =
  identityParams(undefined, DEFAULT_ON);

/** Holds a configured skew between the pack's minimum and maximum. */
export function clampSkew(value: number | undefined,
  p: IdentityParams = DEFAULT_IDENTITY_PARAMS): number {
  if (value === undefined || !Number.isFinite(value)) return p.skew.def;
  return Math.min(p.skew.max, Math.max(p.skew.min, Math.trunc(value)));
}
