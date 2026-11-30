export type MessageSet = Record<string, string>;

/** English wording for every identity and SCIM code. */
export const EN: MessageSet = {
  IDENTITY_EMAIL_UNVERIFIED: "No usable, verified email address.",
  IDENTITY_DOMAIN_NOT_ALLOWED: "The domain {domain} is not allowed.",
  IDENTITY_WRONG_TENANT: "The token is from another directory.",
  IDENTITY_NO_SUBJECT: "The provider sent no {claim}.",
  IDENTITY_TOKEN_INVALID: "The token has no issue time.",
  IDENTITY_TOKEN_FROM_FUTURE: "The token was issued {seconds}s ahead.",
  IDENTITY_TOKEN_TOO_OLD: "The token was issued {seconds}s ago.",
  SCIM_BODY_NOT_USER: "The body must be a SCIM User.",
  SCIM_USERNAME_INVALID: "userName must be an email address.",
  SCIM_USERNAME_REQUIRED: "userName is required.",
  SCIM_PATCH_BODY_INVALID: "The body must be a SCIM PatchOp.",
  SCIM_OP_UNSUPPORTED: "Operation {op} is not supported.",
  SCIM_OP_UNKNOWN: "Unknown operation {op}.",
  SCIM_OP_NOT_OBJECT: "Each operation must be an object.",
  SCIM_FILTER_UNSUPPORTED:
    "Only userName eq and externalId eq filters are supported.",
  SCIM_GROUP_FILTER_UNSUPPORTED:
    "Only displayName eq and externalId eq filters are supported.",
  SCIM_BODY_NOT_GROUP: "The body must be a Group.",
  SCIM_TOO_MANY_MEMBERS: "Too many members in one request.",
  SCIM_DISPLAYNAME_INVALID:
    "displayName is required (at most 256 characters).",
  SCIM_PATH_UNSUPPORTED: "Unsupported operation {op} {path}.",
};
