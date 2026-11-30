# ERP port 1, item 6: identity claims and SCIM helpers

Engine area name for the controller: `identity`
(`@payroll/engine/identity`, barrel `packages/engine/src/identity/index.ts`).

## Ported (ERP file -> MubinFlow file)

| ERP file (import/erp/server/auth/sso) | MubinFlow file |
| --- | --- |
| `claims.ts` | `packages/engine/src/identity/claims.ts` |
| (`group-claims.ts`, not in the import, rebuilt from the tests) | `identity/group-claims.ts` |
| `group-rules.ts` | `identity/group-rules.ts` |
| `scim-format.ts` | `identity/scim-user.ts` |
| `scim-groups-format.ts` | `identity/scim-groups.ts` |
| `settings.ts` (clampSkew, MAX_TOKEN_AGE only) | `identity/params.ts` |
| `errors.ts` (codes only) | `identity/errors.ts`, `messages.ts`, `messages-ar.ts` |

Changes made while adapting:

- Pure helpers only. No SAML or OIDC library, no new dependency.
- `SsoError` and `ScimError` became `EngineError` with stable codes
  (`IDENTITY_*`, `SCIM_*`). SCIM codes carry `status` and `scimType` in
  `detail`; `scimErrorBody(error, text)` builds the RFC 7644 body and
  takes wording from `messages.ts` (EN) or `messages-ar.ts` (AR).
- All constants moved to rule pack `identity-claims`
  (`packages/engine/src/rules/identity-pack.ts`), every param status
  `convention` with source `ENGINE_CONVENTION`: token age 600 s, skew
  30/120/300 s, default MFA values, SAML attribute name lists, group
  claim names, overage markers. SCIM size limits are named constants
  marked as tuning.
- Provider-specific wording was removed. Presets are now
  `DIRECTORY_OIDC`, `GENERIC_OIDC`, `GENERIC_SAML`. The "email verified by
  the domain owner" claim name is supplied by the caller
  (`verifiedEmailClaim`); without it the preferred user name is used, as
  before. The SAML authentication-methods attribute name is a parameter.
  Default SAML attribute lists use standard names only.
- Dates: SCIM views take ISO strings (no `Date`); `checkIssuedAt` takes
  `nowSeconds` from the caller.

## Skipped and why

- `provider-rules.ts`, `request-rules.ts`, `credentials.ts`, env
  `settings.ts` (readSecret, siteUrl, issuer helpers), `saml.ts`,
  `idp-metadata.ts`, `logout-token.ts`, `oidc.ts`: not in this item, or
  need a protocol library or secrets and environment handling.
- `group-claims.ts` and the ERP SCIM tests (`scim.test.ts`,
  `scim-groups.test.ts`) are not in `import/erp`. Group claim reading was
  rebuilt from `group-rules.test.ts`; SCIM tests were written fresh.
- ERP `claims.test.ts` also tests `request-rules`, env settings and
  `ssoMessage`; only the claims, skew and SAML scenarios were ported.

## Adapter

None wired. `packages/api/src/sso` (identity.ts, accounts.ts, service.ts)
signs people in with Google and Microsoft OIDC only and has no group or
role-mapping store: every JIT account gets the `employee` role and an
invited one keeps the owner's chosen role (Rulings 22 and 23). Group to
role mapping needs a mapping table, a stored "granted by group" role and
audit entries, which is new schema and a product decision, so there is no
natural seam yet. SCIM endpoints do not exist either. The engine is
documented and tested, ready for that work. Policy default: nothing is
switched on, so no existing behaviour or headline figure changes.

## Tests

`packages/engine/tests/identity-claims.test.ts`, `identity-groups.test.ts`,
`identity-scim.test.ts`: 54 tests, all pass.
Includes the EN/AR parity test. `npx tsc --noEmit` shows no errors in the
identity files (other areas have pre-existing errors).

## Controller to register

Subpath export `@payroll/engine/identity`. No module ids, nav areas, state
slices or demo keys. Audit action types only when an adapter is added.
Arabic file carries the NEEDS NATIVE REVIEW comment.

## LIBRARY LICENCES

Checked against the npm registry (`npm view <pkg> license version`) on
2026-11-30. Nothing was installed or added.

| Library | Licence | Version seen | Needed for |
| --- | --- | --- | --- |
| `@node-saml/node-saml` | MIT | 5.2.0 | SAML 2.0 service provider: build AuthnRequest, validate signed assertions, logout. |
| `samlify` | MIT | 2.15.1 | Alternative SAML library (service and identity provider roles). |
| `xml-crypto` | MIT | 6.4.0 | XML signature verification; used under node-saml, needed directly for IdP metadata or logout signatures. |
| `@xmldom/xmldom` | MIT | 0.9.12 | XML parsing for metadata and assertions. |
| `openid-client` | MIT | 6.9.1 | OIDC discovery, code flow with PKCE, token exchange. |
| `jose` | MIT | 6.2.18 | JWT and JWKS verification (ID token, logout token). |
| `scim-patch` | Unlicense | 0.9.3 | Optional: full RFC 7644 PATCH engine. |
| `scim2-parse-filter` | Unlicense | 0.3.0 | Optional: full SCIM filter grammar. |
| `scimgateway` | MIT | 6.3.1 | A whole SCIM gateway; too large to embed. |

Recommendation:

- OIDC: the repo already verifies ID tokens in `packages/api/src/sso`;
  adding `jose` (MIT, widely used, no native code) is the low-risk way to
  extend to logout tokens and other issuers. `openid-client` only if the
  hand-written code flow is to be replaced.
- SAML: do not hand-roll XML signature checks. If SAML is required, use
  `@node-saml/node-saml` (MIT) with `xml-crypto` and `@xmldom/xmldom`
  (both MIT); prefer it over `samlify` for the smaller surface. Pin
  versions and watch advisories, because XML signature handling has a
  history of security fixes.
- SCIM: the engine covers Users and Groups with filters `eq` only and
  add/replace/remove PATCH on the supported paths, which is what
  provisioning services send. `scim-patch` and `scim2-parse-filter` are
  Unlicense (public domain dedication, acceptable but unusual; have legal
  confirm) and only worth adding if broader filters are requested.
- All MIT libraries above are permissive; keep their licence texts in the
  third-party notices when any is added. Licences are as reported by the
  registry metadata, not a legal review.
