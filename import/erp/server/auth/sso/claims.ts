import { SsoError } from "./errors";
import { oidcAuthTime, oidcGroups, oidcSid, samlGroups } from "./group-claims";
import { MAX_TOKEN_AGE_SECONDS } from "./settings";

/**
 * Turns what an identity provider asserted (already signature-checked by the protocol library)
 * into the identity we act on, refusing anything that is not safe to match a user with. Pure, so
 * every refusal is unit-tested (claims.test.ts).
 */

export type VerifiedIdentity = {
  /** Stable id at the provider: Entra "<tid>:<oid>", OpenID Connect "sub", SAML NameID. */
  subject: string;
  /** Lower-case email or user principal name the provider vouches for. */
  email: string;
  name: string | null;
  /** True when the provider reports a multi-factor sign-in. */
  mfa: boolean;
  /** Groups and app roles the provider sent (SS-5); `groupsOverage` when it left them out (too many). */
  groups?: string[];
  groupsOverage?: boolean;
  /** The provider's session: OpenID Connect `sid` or SAML SessionIndex (single logout, SS-1). */
  sid?: string | null;
  /** SAML NameID and its format as sent, for a LogoutRequest. */
  nameId?: string | null;
  nameIdFormat?: string | null;
  /** When the person last entered their credentials at the provider, in seconds (step-up, SS-6). */
  authTime?: number | null;
  /** OpenID Connect: the raw ID token, kept encrypted only as id_token_hint for signing out. Never logged. */
  idToken?: string | null;
};

export type ClaimRules = {
  preset: "ENTRA_ID" | "GENERIC_OIDC" | "ADFS" | "GENERIC_SAML";
  tenantId: string | null;
  allowedDomains: string[];
  mfaValues: string[];
  skewSeconds: number;
};

export const DEFAULT_OIDC_MFA_VALUES = ["mfa"];
export const DEFAULT_SAML_MFA_VALUES = [
  "http://schemas.microsoft.com/claims/multipleauthn",
  "http://schemas.microsoft.com/ws/2012/12/authmethod/phonecall",
];

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type Claims = Record<string, unknown>;

function text(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function list(value: unknown): string[] {
  if (Array.isArray(value)) return value.filter((v): v is string => typeof v === "string");
  return typeof value === "string" ? [value] : [];
}

/** The email after the domain rule: lower-case, well formed, and in an allowed domain if any are set. */
export function checkedEmail(raw: string | null, allowedDomains: string[]): string {
  const email = raw?.toLowerCase() ?? "";
  if (!EMAIL_PATTERN.test(email)) throw new SsoError("EMAIL_UNVERIFIED", "no usable email or user principal name");
  const domain = email.split("@")[1];
  const allowed = allowedDomains.map((d) => d.trim().toLowerCase().replace(/^@/, "")).filter(Boolean);
  if (allowed.length > 0 && !allowed.includes(domain)) throw new SsoError("DOMAIN_NOT_ALLOWED", domain);
  return email;
}

/** True when any reported method or context is one the provider is set to treat as multi-factor. */
export function reportsMfa(reported: string[], mfaValues: string[]): boolean {
  const wanted = new Set(mfaValues.map((v) => v.trim().toLowerCase()).filter(Boolean));
  return reported.some((value) => wanted.has(value.trim().toLowerCase()));
}

/** Refuses a token issued in the future (beyond the allowed skew) or longer ago than ten minutes. */
export function checkIssuedAt(iat: unknown, nowSeconds: number, skewSeconds: number): void {
  if (typeof iat !== "number" || !Number.isFinite(iat)) throw new SsoError("TOKEN_INVALID", "iat missing");
  if (iat > nowSeconds + skewSeconds) throw new SsoError("TOKEN_FROM_FUTURE", `iat ${iat - nowSeconds}s ahead`);
  if (nowSeconds - iat > MAX_TOKEN_AGE_SECONDS + skewSeconds)
    throw new SsoError("TOKEN_TOO_OLD", `iat ${nowSeconds - iat}s ago`);
}

/** Entra ID: the directory must be ours; the id is tid+oid; the email is verified domain email or the UPN. */
function entraIdentity(claims: Claims, rules: ClaimRules): Omit<VerifiedIdentity, "mfa"> {
  const tid = text(claims.tid)?.toLowerCase();
  if (!tid || !rules.tenantId || tid !== rules.tenantId.trim().toLowerCase()) {
    throw new SsoError("WRONG_TENANT", `tid ${tid ?? "missing"}`);
  }
  const oid = text(claims.oid);
  if (!oid) throw new SsoError("NO_SUBJECT", "oid missing");
  // `email` is only trusted with xms_edov (domain owner verified); otherwise the UPN, whose domain
  // the directory has verified, is used. An unverified `email` could be set to anyone's address.
  const email =
    claims.xms_edov === true
      ? (text(claims.email) ?? text(claims.preferred_username))
      : text(claims.preferred_username);
  return { subject: `${tid}:${oid}`, email: checkedEmail(email, rules.allowedDomains), name: text(claims.name) };
}

/** Generic OpenID Connect: the email is used only when the provider marks it verified. */
function genericOidcIdentity(claims: Claims, rules: ClaimRules): Omit<VerifiedIdentity, "mfa"> {
  const sub = text(claims.sub);
  if (!sub) throw new SsoError("NO_SUBJECT", "sub missing");
  if (claims.email_verified !== true) throw new SsoError("EMAIL_UNVERIFIED", "email_verified is not true");
  return { subject: sub, email: checkedEmail(text(claims.email), rules.allowedDomains), name: text(claims.name) };
}

/** The identity in a validated ID token (signature, issuer, audience, nonce and expiry already checked). */
export function identityFromIdToken(claims: Claims, rules: ClaimRules, nowSeconds: number): VerifiedIdentity {
  checkIssuedAt(claims.iat, nowSeconds, rules.skewSeconds);
  const base = rules.preset === "ENTRA_ID" ? entraIdentity(claims, rules) : genericOidcIdentity(claims, rules);
  const values = rules.mfaValues.length ? rules.mfaValues : DEFAULT_OIDC_MFA_VALUES;
  const reported = [...list(claims.amr), ...list(claims.acr)];
  const groups = oidcGroups(claims);
  return {
    ...base,
    mfa: reportsMfa(reported, values),
    groups: groups.groups,
    groupsOverage: groups.overage,
    sid: oidcSid(claims),
    authTime: oidcAuthTime(claims),
  };
}

const SAML_EMAIL_ATTRIBUTES = [
  "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/upn",
  "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress",
  "urn:oid:0.9.2342.19200300.100.1.3",
  "email",
  "mail",
  "upn",
];
const SAML_NAME_ATTRIBUTES = [
  "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name",
  "http://schemas.microsoft.com/identity/claims/displayname",
  "displayName",
];
export const SAML_METHODS_ATTRIBUTE = "http://schemas.microsoft.com/claims/authnmethodsreferences";

function firstAttribute(profile: Claims, names: string[]): string | null {
  for (const name of names) {
    const value = list(profile[name])[0];
    if (value?.trim()) return value.trim();
  }
  return null;
}

/**
 * The identity in a validated SAML assertion. A transient NameID changes at every sign-in, so the
 * email or UPN is the stable id then. `contextClassRefs` are the assertion's AuthnContextClassRef values.
 */
export function identityFromSamlProfile(
  profile: Claims,
  contextClassRefs: string[],
  rules: ClaimRules,
  authnInstant: number | null = null,
): VerifiedIdentity {
  const nameId = text(profile.nameID);
  const format = text(profile.nameIDFormat) ?? "";
  const nameIdIsEmail = !!nameId && EMAIL_PATTERN.test(nameId) && !format.endsWith(":transient");
  const email = checkedEmail(
    firstAttribute(profile, SAML_EMAIL_ATTRIBUTES) ?? (nameIdIsEmail ? nameId : null),
    rules.allowedDomains,
  );
  const transient = format.endsWith(":transient");
  if (!nameId && !transient) throw new SsoError("NO_SUBJECT", "NameID missing");
  const subject = transient || !nameId ? email : nameId;
  const values = rules.mfaValues.length ? rules.mfaValues : DEFAULT_SAML_MFA_VALUES;
  const reported = [...list(profile[SAML_METHODS_ATTRIBUTE]), ...contextClassRefs];
  const groups = samlGroups(profile);
  return {
    subject,
    email,
    name: firstAttribute(profile, SAML_NAME_ATTRIBUTES),
    mfa: reportsMfa(reported, values),
    groups: groups.groups,
    groupsOverage: groups.overage,
    sid: text(profile.sessionIndex),
    nameId,
    nameIdFormat: format || null,
    authTime: authnInstant,
  };
}
