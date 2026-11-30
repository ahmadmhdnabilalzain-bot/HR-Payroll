import { EngineError } from "../errors";
import { scimError } from "./errors";
import { EN, type MessageSet } from "./messages";

/**
 * SCIM 2.0 (RFC 7643 and 7644) Users resource: formatting, body and
 * PATCH parsing, filters. Pure; times arrive as ISO strings.
 */
export const USER_SCHEMA = "urn:ietf:params:scim:schemas:core:2.0:User";
export const LIST_SCHEMA =
  "urn:ietf:params:scim:api:messages:2.0:ListResponse";
export const ERROR_SCHEMA = "urn:ietf:params:scim:api:messages:2.0:Error";
export const PATCH_SCHEMA = "urn:ietf:params:scim:api:messages:2.0:PatchOp";

// Tuning limits, not legal rules.
const EMAIL_MAX = 254;
const NAME_MAX = 120;
const EXTERNAL_ID_MAX = 200;

type Json = Record<string, unknown>;

/** The RFC 7644 error body for a refusal raised by this module. */
export function scimErrorBody(error: EngineError,
  text: MessageSet = EN) {
  const { status, scimType, ...params } = error.detail;
  const template = text[error.code] ?? error.code;
  const detail = template.replace(/\{(\w+)\}/g,
    (_, k: string) => params[k] ?? "");
  return { schemas: [ERROR_SCHEMA], status: status ?? "400", detail,
    ...(scimType ? { scimType } : {}) };
}

export interface ScimUserView {
  id: string;
  email: string;
  name: string;
  active: boolean;
  externalId: string | null;
  createdAt: string;
  updatedAt: string;
}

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
    meta: { resourceType: "User", created: user.createdAt,
      lastModified: user.updatedAt,
      location: `${base}/Users/${user.id}` },
  };
}

export interface UserChanges {
  email?: string | undefined;
  name?: string | undefined;
  active?: boolean | undefined;
  externalId?: string | undefined;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function str(value: unknown): string | undefined {
  return typeof value === "string" && value.trim()
    ? value.trim() : undefined;
}

/** SCIM booleans arrive as true/false or as "True"/"False" strings. */
export function scimBool(value: unknown): boolean | undefined {
  if (typeof value === "boolean") return value;
  if (typeof value === "string" && /^(true|false)$/i.test(value.trim())) {
    return value.trim().toLowerCase() === "true";
  }
  return undefined;
}

function nameOf(body: Json): string | undefined {
  const name = (body["name"] ?? {}) as Json;
  const joined = [str(name["givenName"]), str(name["familyName"])]
    .filter(Boolean).join(" ");
  return str(name["formatted"]) ?? str(body["displayName"]) ??
    (joined || undefined);
}

function primaryEmail(body: Json): string | undefined {
  const emails = Array.isArray(body["emails"])
    ? (body["emails"] as Json[]) : [];
  const primary = emails.find((e) => e?.["primary"] === true) ??
    emails.find((e) => e?.["type"] === "work") ?? emails[0];
  return str(primary?.["value"]);
}

function checkedUserEmail(value: string | undefined): string | undefined {
  if (value === undefined) return undefined;
  const email = value.toLowerCase();
  if (!EMAIL.test(email) || email.length > EMAIL_MAX) {
    throw scimError("SCIM_USERNAME_INVALID", "invalidValue");
  }
  return email;
}

/** A full user from POST or PUT; userName (an email) is required. */
export function parseUserBody(body: unknown):
  UserChanges & { email: string } {
  if (!body || typeof body !== "object") {
    throw scimError("SCIM_BODY_NOT_USER", "invalidSyntax");
  }
  const json = body as Json;
  const email = checkedUserEmail(str(json["userName"]) ?? primaryEmail(json));
  if (!email) throw scimError("SCIM_USERNAME_REQUIRED", "invalidValue");
  return { email, name: nameOf(json)?.slice(0, NAME_MAX),
    active: scimBool(json["active"]) ?? true,
    externalId: str(json["externalId"])?.slice(0, EXTERNAL_ID_MAX) };
}

function applyPath(changes: UserChanges, path: string,
  value: unknown): void {
  const p = path.toLowerCase();
  if (p === "active") changes.active = scimBool(value);
  else if (p === "username") changes.email = checkedUserEmail(str(value));
  else if (p === "externalid") {
    changes.externalId = str(value)?.slice(0, EXTERNAL_ID_MAX);
  } else if (p === "displayname" || p === "name.formatted") {
    changes.name = str(value)?.slice(0, NAME_MAX);
  } else if (p.startsWith("emails")) {
    changes.email = checkedUserEmail(str(value));
  }
  // Other attributes (title, phones, addresses) are accepted, ignored.
}

/** The changes in a PatchOp: add/replace on supported paths. */
export function parsePatch(body: unknown): UserChanges {
  const json = (body ?? {}) as Json;
  const schemas = json["schemas"];
  const ops = json["Operations"];
  if (!Array.isArray(schemas) || !schemas.includes(PATCH_SCHEMA) ||
    !Array.isArray(ops)) {
    throw scimError("SCIM_PATCH_BODY_INVALID", "invalidSyntax");
  }
  const changes: UserChanges = {};
  for (const op of ops as Json[]) {
    const kind = String(op?.["op"] ?? "").toLowerCase();
    if (kind !== "replace" && kind !== "add") {
      throw scimError("SCIM_OP_UNSUPPORTED", "invalidSyntax",
        { op: kind || "(none)" });
    }
    const path = op["path"];
    const value = op["value"];
    if (typeof path === "string") applyPath(changes, path, value);
    else if (value && typeof value === "object") {
      for (const [k, v] of Object.entries(value as Json)) {
        applyPath(changes, k, v);
      }
    }
  }
  return changes;
}

/** `userName eq "a@b.ae"` or `externalId eq "123"`; others refused. */
export function parseFilter(filter: string | null):
  { attribute: "userName" | "externalId"; value: string } | null {
  if (!filter) return null;
  const match =
    /^\s*(userName|externalId)\s+eq\s+"([^"]{1,254})"\s*$/i.exec(filter);
  if (!match) throw scimError("SCIM_FILTER_UNSUPPORTED", "invalidFilter");
  return { attribute: match[1]!.toLowerCase() === "username"
    ? "userName" : "externalId", value: match[2]! };
}
