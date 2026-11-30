import { describe, expect, it } from "vitest";
import { checkIssuedAt, identityFromIdToken, identityFromSamlProfile, reportsMfa, type ClaimRules } from "./claims";
import { assessAuthRequest } from "./request-rules";
import { clampSkew, entraIssuer, normaliseProviderKey, readSecret, siteUrl } from "./settings";
import { ssoMessage } from "./errors";

const TENANT = "11111111-2222-3333-4444-555555555555";
const NOW = 1_800_000_000;
const entra: ClaimRules = {
  preset: "ENTRA_ID",
  tenantId: TENANT,
  allowedDomains: ["manar.ae"],
  mfaValues: [],
  skewSeconds: 60,
};

function code(fn: () => unknown): string {
  try {
    fn();
  } catch (error) {
    return (error as { code: string }).code;
  }
  return "ACCEPTED";
}

const entraClaims = (extra: Record<string, unknown> = {}) => ({
  iat: NOW,
  tid: TENANT,
  oid: "oid-1",
  preferred_username: "Ali@Manar.ae",
  email: "ali@manar.ae",
  name: "Ali",
  ...extra,
});

describe("Entra ID claims", () => {
  it("uses tenant and object id as the subject and the UPN as the email", () => {
    expect(identityFromIdToken(entraClaims(), entra, NOW)).toEqual({
      subject: `${TENANT}:oid-1`,
      email: "ali@manar.ae",
      name: "Ali",
      mfa: false,
      groups: [],
      groupsOverage: false,
      sid: null,
      authTime: null,
    });
  });
  it("refuses another tenant", () =>
    expect(
      code(() => identityFromIdToken(entraClaims({ tid: "99999999-2222-3333-4444-555555555555" }), entra, NOW)),
    ).toBe("WRONG_TENANT"));
  it("refuses a token without a tenant", () =>
    expect(code(() => identityFromIdToken(entraClaims({ tid: undefined }), entra, NOW))).toBe("WRONG_TENANT"));
  it("refuses a token without an object id", () =>
    expect(code(() => identityFromIdToken(entraClaims({ oid: undefined }), entra, NOW))).toBe("NO_SUBJECT"));
  it("ignores an unverified email claim and uses the UPN", () => {
    const id = identityFromIdToken(
      entraClaims({ email: "ceo@manar.ae", preferred_username: "intern@manar.ae" }),
      entra,
      NOW,
    );
    expect(id.email).toBe("intern@manar.ae");
  });
  it("uses the email when its domain owner is verified", () => {
    expect(identityFromIdToken(entraClaims({ xms_edov: true, email: "ali.h@manar.ae" }), entra, NOW).email).toBe(
      "ali.h@manar.ae",
    );
  });
  it("refuses a UPN outside the allowed domains", () =>
    expect(code(() => identityFromIdToken(entraClaims({ preferred_username: "a@contoso.com" }), entra, NOW))).toBe(
      "DOMAIN_NOT_ALLOWED",
    ));
  it("refuses a missing UPN", () =>
    expect(code(() => identityFromIdToken(entraClaims({ preferred_username: undefined }), entra, NOW))).toBe(
      "EMAIL_UNVERIFIED",
    ));
  it("reads MFA from amr", () =>
    expect(identityFromIdToken(entraClaims({ amr: ["pwd", "mfa"] }), entra, NOW).mfa).toBe(true));
});

describe("generic OpenID Connect claims", () => {
  const rules: ClaimRules = { ...entra, preset: "GENERIC_OIDC", tenantId: null, allowedDomains: [] };
  it("refuses a missing subject", () =>
    expect(code(() => identityFromIdToken({ iat: NOW, email: "a@b.ae", email_verified: true }, rules, NOW))).toBe(
      "NO_SUBJECT",
    ));
  it("refuses email_verified given as a string", () =>
    expect(
      code(() => identityFromIdToken({ iat: NOW, sub: "s", email: "a@b.ae", email_verified: "true" }, rules, NOW)),
    ).toBe("EMAIL_UNVERIFIED"));
  it("accepts any domain when none is listed", () =>
    expect(identityFromIdToken({ iat: NOW, sub: "s", email: "a@b.ae", email_verified: true }, rules, NOW).email).toBe(
      "a@b.ae",
    ));
  it("honours configured acr values as MFA", () =>
    expect(
      identityFromIdToken(
        { iat: NOW, sub: "s", email: "a@b.ae", email_verified: true, acr: "urn:mace:mfa" },
        { ...rules, mfaValues: ["urn:mace:mfa"] },
        NOW,
      ).mfa,
    ).toBe(true));
});

describe("issued-at and clock skew", () => {
  it("accepts within the skew", () => expect(code(() => checkIssuedAt(NOW + 50, NOW, 60))).toBe("ACCEPTED"));
  it("refuses beyond the skew", () => expect(code(() => checkIssuedAt(NOW + 61, NOW, 60))).toBe("TOKEN_FROM_FUTURE"));
  it("refuses older than ten minutes plus skew", () =>
    expect(code(() => checkIssuedAt(NOW - 661, NOW, 60))).toBe("TOKEN_TOO_OLD"));
  it("refuses a missing iat", () => expect(code(() => checkIssuedAt(undefined, NOW, 60))).toBe("TOKEN_INVALID"));
  it("holds the skew between 30 and 300 seconds", () => {
    expect(clampSkew(5)).toBe(30);
    expect(clampSkew(9999)).toBe(300);
    expect(clampSkew(undefined)).toBe(120);
  });
});

describe("SAML profile", () => {
  const rules: ClaimRules = {
    preset: "ADFS",
    tenantId: null,
    allowedDomains: ["manar.ae"],
    mfaValues: [],
    skewSeconds: 60,
  };
  it("refuses a persistent profile without NameID or email", () =>
    expect(code(() => identityFromSamlProfile({}, [], rules))).toBe("EMAIL_UNVERIFIED"));
  it("treats the multipleauthn context as MFA", () => {
    const profile = {
      nameID: "S-1-5-21",
      nameIDFormat: "urn:oasis:names:tc:SAML:2.0:nameid-format:persistent",
      upn: "ali@manar.ae",
    };
    expect(
      identityFromSamlProfile(profile, ["http://schemas.microsoft.com/claims/multipleauthn"], rules),
    ).toMatchObject({ subject: "S-1-5-21", mfa: true });
  });
  it("matches MFA values without regard to case", () => expect(reportsMfa(["MFA"], ["mfa"])).toBe(true));
});

describe("returned sign-in requests", () => {
  const now = new Date("2026-11-16T10:00:00Z");
  const row = { providerId: "p1", bindingHash: "h1", expiresAt: new Date("2026-11-16T10:05:00Z"), usedAt: null };
  it("accepts the right browser in time", () =>
    expect(assessAuthRequest(row, { providerId: "p1", bindingHash: "h1", now })).toBeNull());
  it("refuses an unknown state", () =>
    expect(assessAuthRequest(null, { providerId: "p1", bindingHash: "h1", now })).toBe("REQUEST_UNKNOWN"));
  it("refuses a state of another provider", () =>
    expect(assessAuthRequest(row, { providerId: "p2", bindingHash: "h1", now })).toBe("REQUEST_UNKNOWN"));
  it("refuses another browser", () =>
    expect(assessAuthRequest(row, { providerId: "p1", bindingHash: "h2", now })).toBe("BROWSER_MISMATCH"));
  it("refuses a browser without the cookie", () =>
    expect(assessAuthRequest(row, { providerId: "p1", bindingHash: null, now })).toBe("BROWSER_MISMATCH"));
  it("refuses a used request", () =>
    expect(assessAuthRequest({ ...row, usedAt: now }, { providerId: "p1", bindingHash: "h1", now })).toBe(
      "REQUEST_USED",
    ));
  it("refuses an expired request", () =>
    expect(assessAuthRequest(row, { providerId: "p1", bindingHash: "h1", now: new Date("2026-11-16T10:06:00Z") })).toBe(
      "REQUEST_EXPIRED",
    ));
});

describe("environment settings", () => {
  it("normalises provider keys", () => {
    expect(normaliseProviderKey("mao entra")).toBe("MAO_ENTRA");
    expect(normaliseProviderKey("1bad")).toBeNull();
    expect(normaliseProviderKey("a;rm")).toBeNull();
  });
  it("reads secrets only from the named variable", () => {
    expect(readSecret("MAO", "CLIENT_SECRET", { SSO_MAO_CLIENT_SECRET: " s3cret " })).toBe("s3cret");
    expect(readSecret("MAO", "CLIENT_SECRET", {})).toBeNull();
    expect(readSecret("MAO", "SAML_SP_KEY", { SSO_MAO_SAML_SP_KEY: "a\\nb" })).toBe("a\nb");
  });
  it("trusts only APP_URL for the site address", () => {
    expect(siteUrl({ APP_URL: "https://erp.manar.ae/", NODE_ENV: "production" })).toBe("https://erp.manar.ae");
    expect(siteUrl({ NODE_ENV: "production" })).toBeNull();
    expect(siteUrl({ APP_URL: "http://erp.manar.ae", NODE_ENV: "production" })).toBeNull();
    expect(siteUrl({ NODE_ENV: "development" })).toBe("http://localhost:3000");
  });
  it("accepts only a directory id as Entra tenant", () => {
    expect(entraIssuer(TENANT)).toBe(`https://login.microsoftonline.com/${TENANT}/v2.0`);
    expect(entraIssuer("common")).toBeNull();
    expect(entraIssuer("organizations")).toBeNull();
  });
  it("shows only fixed messages", () => {
    expect(ssoMessage("USER_UNKNOWN")).toContain("no account");
    expect(ssoMessage("<script>")).toContain("could not be completed");
  });
});
