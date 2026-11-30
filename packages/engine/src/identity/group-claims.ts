import { DEFAULT_IDENTITY_PARAMS, type IdentityParams } from "./params";

export type Claims = Record<string, unknown>;
export interface GroupRead { groups: string[]; overage: boolean }

function strings(value: unknown): string[] {
  const items = Array.isArray(value) ? value : [value];
  return items.filter((v): v is string => typeof v === "string")
    .map((v) => v.trim()).filter((v) => v !== "");
}

/** Groups and roles in a token; overage when the provider omitted them. */
export function oidcGroups(claims: Claims,
  p: IdentityParams = DEFAULT_IDENTITY_PARAMS): GroupRead {
  const groups = p.oidcGroupClaims.flatMap((n) =>
    claims[n] === undefined ? [] : strings(claims[n]));
  const names = claims["_claim_names"];
  const aggregated = typeof names === "object" && names !== null &&
    Object.hasOwn(names, "groups");
  const overage = claims[p.oidcGroupOverageFlag] === true || aggregated;
  return { groups: [...new Set(groups)], overage };
}

/** Groups in an assertion's attributes; overage by marker attribute. */
export function samlGroups(profile: Claims,
  p: IdentityParams = DEFAULT_IDENTITY_PARAMS): GroupRead {
  const groups = Object.entries(profile)
    .filter(([name]) => p.samlGroupAttributes.includes(name))
    .flatMap(([, value]) => strings(value));
  const overage = Object.keys(profile).some((name) =>
    p.samlGroupOverageAttributes.some((m) => name.endsWith(m)));
  return { groups: [...new Set(groups)], overage };
}

export function oidcSid(claims: Claims): string | null {
  const sid = claims["sid"];
  return typeof sid === "string" && sid.trim() !== "" ? sid.trim() : null;
}

export function oidcAuthTime(claims: Claims): number | null {
  const t = claims["auth_time"];
  return typeof t === "number" && Number.isFinite(t) ? t : null;
}
