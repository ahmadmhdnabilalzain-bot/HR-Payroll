/**
 * SCIM 2.0 (RFC 7643/7644) message shapes for the Users resource, as Microsoft Entra ID provisioning
 * and other provisioning services send them. Pure, so parsing is unit-tested (scim.test.ts).
 */

export const USER_SCHEMA = "urn:ietf:params:scim:schemas:core:2.0:User";
export const LIST_SCHEMA = "urn:ietf:params:scim:api:messages:2.0:ListResponse";
export const ERROR_SCHEMA = "urn:ietf:params:scim:api:messages:2.0:Error";
export const PATCH_SCHEMA = "urn:ietf:params:scim:api:messages:2.0:PatchOp";

export class ScimError extends Error {
  constructor(
    readonly status: number,
    readonly detail: string,
    readonly scimType?: string,
  ) {
    super(detail);
  }
}

export function scimErrorBody(error: ScimError) {
  return {
    schemas: [ERROR_SCHEMA],
    status: String(error.status),
    detail: error.detail,
    ...(error.scimType ? { scimType: error.scimType } : {}),
  };
}

export type ScimUserView = {
  id: string;
  email: string;
  name: string;
  active: boolean;
  externalId: string | null;
  createdAt: Date;
  updatedAt: Date;
};

export function scimUser(user: ScimUserView, base: string) {
  return {
    schemas: [USER_SCHEMA],
    id: user.id,
    ...(user.externalId ? { externalId: user.externalId } : {}),
    userName: user.email,
    name: { formatted: user.name },
    displayName: user.name,
    emails: [{ value: user.email, type: "work", primary: true }],
    active: user.active,
    meta: {
      resourceType: "User",
      created: user.createdAt.toISOString(),
      lastModified: user.updatedAt.toISOString(),
      location: `${base}/Users/${user.id}`,
    },
  };
}

export type UserChanges = { email?: string; name?: string; active?: boolean; externalId?: string };

type Json = Record<string, unknown>;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function str(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

/** SCIM booleans arrive as true/false or, from Entra ID, as "True"/"False". */
export function scimBool(value: unknown): boolean | undefined {
  if (typeof value === "boolean") return value;
  if (typeof value === "string" && /^(true|false)$/i.test(value.trim())) return value.trim().toLowerCase() === "true";
  return undefined;
}

function nameOf(body: Json): string | undefined {
  const name = (body.name ?? {}) as Json;
  const joined = [str(name.givenName), str(name.familyName)].filter(Boolean).join(" ");
  return str(name.formatted) ?? str(body.displayName) ?? (joined || undefined);
}

function primaryEmail(body: Json): string | undefined {
  const emails = Array.isArray(body.emails) ? (body.emails as Json[]) : [];
  const primary = emails.find((e) => e?.primary === true) ?? emails.find((e) => e?.type === "work") ?? emails[0];
  return str(primary?.value);
}

function checkedEmail(value: string | undefined): string | undefined {
  if (value === undefined) return undefined;
  const email = value.toLowerCase();
  if (!EMAIL.test(email) || email.length > 254)
    throw new ScimError(400, "userName must be an email address.", "invalidValue");
  return email;
}

/** A full user from POST or PUT. userName (an email, as Entra ID sends the UPN) is required. */
export function parseUserBody(body: unknown): Required<Pick<UserChanges, "email">> & UserChanges {
  if (!body || typeof body !== "object") throw new ScimError(400, "The body must be a SCIM User.", "invalidSyntax");
  const json = body as Json;
  const email = checkedEmail(str(json.userName) ?? primaryEmail(json));
  if (!email) throw new ScimError(400, "userName is required.", "invalidValue");
  return {
    email,
    name: nameOf(json)?.slice(0, 120),
    active: scimBool(json.active) ?? true,
    externalId: str(json.externalId)?.slice(0, 200),
  };
}

function applyPath(changes: UserChanges, path: string, value: unknown): void {
  const p = path.toLowerCase();
  if (p === "active") changes.active = scimBool(value);
  else if (p === "username") changes.email = checkedEmail(str(value));
  else if (p === "externalid") changes.externalId = str(value)?.slice(0, 200);
  else if (p === "displayname" || p === "name.formatted") changes.name = str(value)?.slice(0, 120);
  else if (p.startsWith("emails")) changes.email = checkedEmail(str(value));
  // Other attributes (title, phone numbers, addresses) are accepted and ignored.
}

/** The changes in a PatchOp: add/replace on supported paths, or a value object without a path. */
export function parsePatch(body: unknown): UserChanges {
  const json = (body ?? {}) as Json;
  if (!Array.isArray(json.schemas) || !json.schemas.includes(PATCH_SCHEMA) || !Array.isArray(json.Operations)) {
    throw new ScimError(400, "The body must be a SCIM PatchOp.", "invalidSyntax");
  }
  const changes: UserChanges = {};
  for (const op of json.Operations as Json[]) {
    const kind = String(op?.op ?? "").toLowerCase();
    if (kind !== "replace" && kind !== "add")
      throw new ScimError(400, `Operation ${kind || "(none)"} is not supported.`, "invalidSyntax");
    if (typeof op.path === "string") applyPath(changes, op.path, op.value);
    else if (op.value && typeof op.value === "object") {
      for (const [key, value] of Object.entries(op.value as Json)) applyPath(changes, key, value);
    }
  }
  return changes;
}

/** `userName eq "a@b.ae"` or `externalId eq "123"`; any other filter is refused. */
export function parseFilter(filter: string | null): { attribute: "userName" | "externalId"; value: string } | null {
  if (!filter) return null;
  const match = /^\s*(userName|externalId)\s+eq\s+"([^"]{1,254})"\s*$/i.exec(filter);
  if (!match) throw new ScimError(400, "Only userName eq and externalId eq filters are supported.", "invalidFilter");
  return { attribute: match[1].toLowerCase() === "username" ? "userName" : "externalId", value: match[2] };
}
