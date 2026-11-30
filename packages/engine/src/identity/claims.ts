import { identityError } from "./errors";
import { oidcAuthTime, oidcGroups, oidcSid, samlGroups,
  type Claims } from "./group-claims";
import { DEFAULT_IDENTITY_PARAMS, type IdentityParams } from "./params";

/**
 * Turns what a provider asserted (already signature-checked by the
 * protocol library, which is not part of the engine) into the identity
 * we act on, refusing anything unsafe to match a person with.
 */
export interface VerifiedIdentity {
  /** Stable id at the provider: "<tid>:<oid>", OIDC "sub", SAML NameID. */
  subject: string;
  /** Lower-case email the provider vouches for. */
  email: string;
  name: string | null;
  /** True when the provider reports a multi-factor sign-in. */
  mfa: boolean;
  groups?: string[];
  /** The provider left the groups out (too many). */
  groupsOverage?: boolean;
  /** OIDC `sid` or SAML SessionIndex (single logout). */
  sid?: string | null;
  nameId?: string | null;
  nameIdFormat?: string | null;
  /** When the person last entered credentials, in seconds. */
  authTime?: number | null;
}

export interface ClaimRules {
  preset: "DIRECTORY_OIDC" | "GENERIC_OIDC" | "GENERIC_SAML";
  tenantId: string | null;
  allowedDomains: string[];
  /** Empty: the pack default values apply. */
  mfaValues: string[];
  skewSeconds: number;
  /**
   * Directory presets only: a boolean claim that says the `email` claim
   * is domain-verified. Without it the preferred user name is used.
   */
  verifiedEmailClaim?: string | null;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function text(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function list(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.filter((v): v is string => typeof v === "string");
  }
  return typeof value === "string" ? [value] : [];
}

/** The email after the domain rule: lower case, well formed, allowed. */
export function checkedEmail(raw: string | null,
  allowedDomains: string[]): string {
  const email = raw?.toLowerCase() ?? "";
  if (!EMAIL_PATTERN.test(email)) {
    throw identityError("IDENTITY_EMAIL_UNVERIFIED");
  }
  const domain = email.split("@")[1]!;
  const allowed = allowedDomains
    .map((d) => d.trim().toLowerCase().replace(/^@/, ""))
    .filter(Boolean);
  if (allowed.length > 0 && !allowed.includes(domain)) {
    throw identityError("IDENTITY_DOMAIN_NOT_ALLOWED", { domain });
  }
  return email;
}

/** True when any reported value is one treated as multi-factor. */
export function reportsMfa(reported: string[],
  mfaValues: string[]): boolean {
  const wanted = new Set(
    mfaValues.map((v) => v.trim().toLowerCase()).filter(Boolean));
  return reported.some((v) => wanted.has(v.trim().toLowerCase()));
}

/** Refuses a token from the future (past the skew) or too old. */
export function checkIssuedAt(iat: unknown, nowSeconds: number,
  skewSeconds: number,
  p: IdentityParams = DEFAULT_IDENTITY_PARAMS): void {
  if (typeof iat !== "number" || !Number.isFinite(iat)) {
    throw identityError("IDENTITY_TOKEN_INVALID");
  }
  if (iat > nowSeconds + skewSeconds) {
    throw identityError("IDENTITY_TOKEN_FROM_FUTURE",
      { seconds: String(iat - nowSeconds) });
  }
  if (nowSeconds - iat > p.maxTokenAgeSeconds + skewSeconds) {
    throw identityError("IDENTITY_TOKEN_TOO_OLD",
      { seconds: String(nowSeconds - iat) });
  }
}

type Base = Omit<VerifiedIdentity, "mfa">;

/** Directory: the tenant must be ours; the id is tid plus oid. */
function directoryIdentity(c: Claims, rules: ClaimRules): Base {
  const tid = text(c["tid"])?.toLowerCase();
  if (!tid || !rules.tenantId ||
    tid !== rules.tenantId.trim().toLowerCase()) {
    throw identityError("IDENTITY_WRONG_TENANT", { tid: tid ?? "" });
  }
  const oid = text(c["oid"]);
  if (!oid) throw identityError("IDENTITY_NO_SUBJECT", { claim: "oid" });
  // An unverified `email` could be set to anyone's address: it is only
  // trusted when the configured verification claim is true.
  const flag = rules.verifiedEmailClaim;
  const trusted = flag !== undefined && flag !== null && c[flag] === true;
  const email = trusted
    ? (text(c["email"]) ?? text(c["preferred_username"]))
    : text(c["preferred_username"]);
  return { subject: `${tid}:${oid}`,
    email: checkedEmail(email, rules.allowedDomains),
    name: text(c["name"]) };
}

/** Generic OIDC: the email is used only when marked verified. */
function genericIdentity(c: Claims, rules: ClaimRules): Base {
  const sub = text(c["sub"]);
  if (!sub) throw identityError("IDENTITY_NO_SUBJECT", { claim: "sub" });
  if (c["email_verified"] !== true) {
    throw identityError("IDENTITY_EMAIL_UNVERIFIED");
  }
  return { subject: sub,
    email: checkedEmail(text(c["email"]), rules.allowedDomains),
    name: text(c["name"]) };
}

/** The identity in a validated ID token. */
export function identityFromIdToken(claims: Claims, rules: ClaimRules,
  nowSeconds: number,
  p: IdentityParams = DEFAULT_IDENTITY_PARAMS): VerifiedIdentity {
  checkIssuedAt(claims["iat"], nowSeconds, rules.skewSeconds, p);
  const base = rules.preset === "DIRECTORY_OIDC"
    ? directoryIdentity(claims, rules) : genericIdentity(claims, rules);
  const values = rules.mfaValues.length ? rules.mfaValues
    : p.oidcMfaValues;
  const reported = [...list(claims["amr"]), ...list(claims["acr"])];
  const groups = oidcGroups(claims, p);
  return { ...base, mfa: reportsMfa(reported, values),
    groups: groups.groups, groupsOverage: groups.overage,
    sid: oidcSid(claims), authTime: oidcAuthTime(claims) };
}

function firstAttribute(profile: Claims, names: string[]): string | null {
  for (const name of names) {
    const value = list(profile[name])[0];
    if (value?.trim()) return value.trim();
  }
  return null;
}

/**
 * The identity in a validated SAML assertion. A transient NameID
 * changes at every sign-in, so the email is the stable id then.
 * `methodAttribute` names the attribute listing authentication
 * methods, if the provider sends one.
 */
export function identityFromSamlProfile(profile: Claims,
  contextClassRefs: string[], rules: ClaimRules,
  authnInstant: number | null = null, methodAttribute: string | null = null,
  p: IdentityParams = DEFAULT_IDENTITY_PARAMS): VerifiedIdentity {
  const nameId = text(profile["nameID"]);
  const format = text(profile["nameIDFormat"]) ?? "";
  const transient = format.endsWith(":transient");
  const nameIdIsEmail = !!nameId && EMAIL_PATTERN.test(nameId) &&
    !transient;
  const email = checkedEmail(
    firstAttribute(profile, p.samlEmailAttributes) ??
      (nameIdIsEmail ? nameId : null),
    rules.allowedDomains);
  if (!nameId && !transient) {
    throw identityError("IDENTITY_NO_SUBJECT", { claim: "NameID" });
  }
  const values = rules.mfaValues.length ? rules.mfaValues
    : p.samlMfaValues;
  const methods = methodAttribute === null ? []
    : list(profile[methodAttribute]);
  const groups = samlGroups(profile, p);
  return { subject: transient || !nameId ? email : nameId, email,
    name: firstAttribute(profile, p.samlNameAttributes),
    mfa: reportsMfa([...methods, ...contextClassRefs], values),
    groups: groups.groups, groupsOverage: groups.overage,
    sid: text(profile["sessionIndex"]), nameId,
    nameIdFormat: format || null, authTime: authnInstant };
}
