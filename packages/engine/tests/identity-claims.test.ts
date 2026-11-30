import { describe, expect, it } from "vitest";
import { checkIssuedAt, identityFromIdToken, identityFromSamlProfile,
  reportsMfa, type ClaimRules } from "../src/identity/claims";
import { clampSkew, identityParams } from "../src/identity/params";
import { IDENTITY_PACKS } from "../src/rules/identity-pack";

const TENANT = "11111111-2222-3333-4444-555555555555";
const NOW = 1_800_000_000;
const directory: ClaimRules = { preset: "DIRECTORY_OIDC", tenantId: TENANT,
  allowedDomains: ["zarqan.example"], mfaValues: [], skewSeconds: 60,
  verifiedEmailClaim: "domain_verified" };

function code(fn: () => unknown): string {
  try {
    fn();
  } catch (error) {
    return (error as { code: string }).code;
  }
  return "ACCEPTED";
}

const claims = (extra: Record<string, unknown> = {}) => ({ iat: NOW,
  tid: TENANT, oid: "oid-1", preferred_username: "Ali@Zarqan.example",
  email: "ali@zarqan.example", name: "Ali", ...extra });

describe("directory claims", () => {
  it("uses tenant and object id as subject and the user name as email",
    () => {
      expect(identityFromIdToken(claims(), directory, NOW)).toEqual({
        subject: `${TENANT}:oid-1`, email: "ali@zarqan.example",
        name: "Ali", mfa: false, groups: [], groupsOverage: false,
        sid: null, authTime: null });
    });
  it("refuses another tenant", () =>
    expect(code(() => identityFromIdToken(
      claims({ tid: "99999999-2222-3333-4444-555555555555" }),
      directory, NOW))).toBe("IDENTITY_WRONG_TENANT"));
  it("refuses a token without a tenant", () =>
    expect(code(() => identityFromIdToken(claims({ tid: undefined }),
      directory, NOW))).toBe("IDENTITY_WRONG_TENANT"));
  it("refuses a token without an object id", () =>
    expect(code(() => identityFromIdToken(claims({ oid: undefined }),
      directory, NOW))).toBe("IDENTITY_NO_SUBJECT"));
  it("ignores an unverified email claim and uses the user name", () => {
    const id = identityFromIdToken(claims({ email: "ceo@zarqan.example",
      preferred_username: "intern@zarqan.example" }), directory, NOW);
    expect(id.email).toBe("intern@zarqan.example");
  });
  it("uses the email when the domain owner is verified", () => {
    const id = identityFromIdToken(claims({ domain_verified: true,
      email: "ali.h@zarqan.example" }), directory, NOW);
    expect(id.email).toBe("ali.h@zarqan.example");
  });
  it("never trusts the email without a configured verification claim",
    () => {
      const rules = { ...directory, verifiedEmailClaim: null };
      const id = identityFromIdToken(claims({ domain_verified: true,
        email: "ceo@zarqan.example" }), rules, NOW);
      expect(id.email).toBe("ali@zarqan.example");
    });
  it("refuses a user name outside the allowed domains", () =>
    expect(code(() => identityFromIdToken(
      claims({ preferred_username: "a@other.example" }), directory, NOW)))
      .toBe("IDENTITY_DOMAIN_NOT_ALLOWED"));
  it("refuses a missing user name", () =>
    expect(code(() => identityFromIdToken(
      claims({ preferred_username: undefined }), directory, NOW)))
      .toBe("IDENTITY_EMAIL_UNVERIFIED"));
  it("reads MFA from amr", () =>
    expect(identityFromIdToken(claims({ amr: ["pwd", "mfa"] }), directory,
      NOW).mfa).toBe(true));
});

describe("generic OpenID Connect claims", () => {
  const rules: ClaimRules = { ...directory, preset: "GENERIC_OIDC",
    tenantId: null, allowedDomains: [] };
  const base = { iat: NOW, sub: "s", email: "a@b.example",
    email_verified: true };
  it("refuses a missing subject", () =>
    expect(code(() => identityFromIdToken(
      { iat: NOW, email: "a@b.example", email_verified: true }, rules,
      NOW))).toBe("IDENTITY_NO_SUBJECT"));
  it("refuses email_verified given as a string", () =>
    expect(code(() => identityFromIdToken(
      { ...base, email_verified: "true" }, rules, NOW)))
      .toBe("IDENTITY_EMAIL_UNVERIFIED"));
  it("accepts any domain when none is listed", () =>
    expect(identityFromIdToken(base, rules, NOW).email)
      .toBe("a@b.example"));
  it("honours configured acr values as MFA", () =>
    expect(identityFromIdToken({ ...base, acr: "urn:mace:mfa" },
      { ...rules, mfaValues: ["urn:mace:mfa"] }, NOW).mfa).toBe(true));
});

describe("issued-at and clock skew", () => {
  it("accepts within the skew", () =>
    expect(code(() => checkIssuedAt(NOW + 50, NOW, 60))).toBe("ACCEPTED"));
  it("refuses beyond the skew", () =>
    expect(code(() => checkIssuedAt(NOW + 61, NOW, 60)))
      .toBe("IDENTITY_TOKEN_FROM_FUTURE"));
  it("refuses older than ten minutes plus skew", () =>
    expect(code(() => checkIssuedAt(NOW - 661, NOW, 60)))
      .toBe("IDENTITY_TOKEN_TOO_OLD"));
  it("refuses a missing iat", () =>
    expect(code(() => checkIssuedAt(undefined, NOW, 60)))
      .toBe("IDENTITY_TOKEN_INVALID"));
  it("holds the skew between 30 and 300 seconds", () => {
    expect(clampSkew(5)).toBe(30);
    expect(clampSkew(9999)).toBe(300);
    expect(clampSkew(undefined)).toBe(120);
  });
});

describe("SAML profile", () => {
  const rules: ClaimRules = { preset: "GENERIC_SAML", tenantId: null,
    allowedDomains: ["zarqan.example"], mfaValues: [], skewSeconds: 60 };
  const mfa = "urn:oasis:names:tc:SAML:2.0:ac:classes:MobileTwoFactorContract";
  it("refuses a persistent profile without NameID or email", () =>
    expect(code(() => identityFromSamlProfile({}, [], rules)))
      .toBe("IDENTITY_EMAIL_UNVERIFIED"));
  it("treats a two-factor context class as MFA", () => {
    const profile = { nameID: "S-1-5-21",
      nameIDFormat: "urn:oasis:names:tc:SAML:2.0:nameid-format:persistent",
      upn: "ali@zarqan.example" };
    expect(identityFromSamlProfile(profile, [mfa], rules))
      .toMatchObject({ subject: "S-1-5-21", mfa: true });
  });
  it("uses the email as subject for a transient NameID", () => {
    const profile = { nameID: "x1",
      nameIDFormat: "urn:oasis:names:tc:SAML:2.0:nameid-format:transient",
      mail: "Ali@zarqan.example" };
    expect(identityFromSamlProfile(profile, [], rules).subject)
      .toBe("ali@zarqan.example");
  });
  it("reads MFA from a named methods attribute", () => {
    const profile = { nameID: "n", mail: "a@zarqan.example", methods: "MFA" };
    expect(identityFromSamlProfile(profile, [], { ...rules,
      mfaValues: ["mfa"] }, null, "methods").mfa).toBe(true);
  });
  it("matches MFA values without regard to case", () =>
    expect(reportsMfa(["MFA"], ["mfa"])).toBe(true));
});

describe("identity pack", () => {
  it("marks every param as a convention, never a legal rule", () => {
    const params = IDENTITY_PACKS[0]!.params;
    for (const p of Object.values(params)) {
      expect(p.status).toBe("convention");
    }
    expect(identityParams(undefined, "2026-11-30").maxTokenAgeSeconds)
      .toBe(600);
  });
});
