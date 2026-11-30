import { scimError } from "./errors";
import { PATCH_SCHEMA } from "./scim-user";

/**
 * SCIM 2.0 Groups messages (RFC 7643 section 4.2, RFC 7644 PATCH).
 * Pure; times arrive as ISO strings.
 */
export const GROUP_SCHEMA = "urn:ietf:params:scim:schemas:core:2.0:Group";

// Tuning limits, not legal rules.
const MAX_MEMBERS = 5000;
const MAX_OPERATIONS = 200;
const MEMBER_ID_MAX = 64;
const NAME_MAX = 256;

export interface GroupBody {
  displayName: string;
  externalId: string | null;
  members: string[];
}

export interface GroupPatch {
  displayName?: string;
  externalId?: string | null;
  add: string[];
  remove: string[];
  /** Members replaced as a whole. */
  replace?: string[];
}

type Json = Record<string, unknown>;

const isObject = (v: unknown): v is Json =>
  !!v && typeof v === "object" && !Array.isArray(v);

function memberIds(value: unknown): string[] {
  const items = Array.isArray(value) ? value
    : value === undefined || value === null ? [] : [value];
  const ids = items
    .map((m) => (isObject(m) ? m["value"] : m))
    .filter((v): v is string => typeof v === "string" && v.trim() !== "");
  if (ids.length > MAX_MEMBERS) {
    throw scimError("SCIM_TOO_MANY_MEMBERS", "tooMany");
  }
  return [...new Set(ids.map((v) => v.trim().slice(0, MEMBER_ID_MAX)))];
}

function displayNameOf(value: unknown): string {
  if (typeof value !== "string" || !value.trim() ||
    value.length > NAME_MAX) {
    throw scimError("SCIM_DISPLAYNAME_INVALID", "invalidValue");
  }
  return value.trim();
}

/** POST / PUT body. */
export function parseGroupBody(body: unknown): GroupBody {
  if (!isObject(body)) {
    throw scimError("SCIM_BODY_NOT_GROUP", "invalidSyntax");
  }
  const ext = body["externalId"];
  const externalId = typeof ext === "string" && ext.trim()
    ? ext.trim().slice(0, NAME_MAX) : null;
  return { displayName: displayNameOf(body["displayName"]), externalId,
    members: memberIds(body["members"]) };
}

/** `members[value eq "id"]` names one member to remove. */
const MEMBER_FILTER = /^members\[\s*value\s+eq\s+"([^"]{1,64})"\s*\]$/i;

function applyMembers(patch: GroupPatch, op: string,
  value: unknown): void {
  if (op === "add") patch.add.push(...memberIds(value));
  else if (op === "replace") patch.replace = memberIds(value);
  else if (value === undefined) patch.replace = [];
  else patch.remove.push(...memberIds(value));
}

function applyOperation(patch: GroupPatch, op: string, path: string,
  value: unknown): void {
  const filtered = MEMBER_FILTER.exec(path);
  if (op === "remove" && filtered) {
    patch.remove.push(filtered[1]!);
  } else if (path === "members") {
    applyMembers(patch, op, value);
  } else if (path === "displayname") {
    patch.displayName = displayNameOf(value);
  } else if (path === "externalid") {
    patch.externalId = typeof value === "string"
      ? value.trim().slice(0, NAME_MAX) || null : null;
  } else if (path === "" && op !== "remove" && isObject(value)) {
    for (const [k, inner] of Object.entries(value)) {
      applyOperation(patch, op, k.toLowerCase(), inner);
    }
  } else {
    throw scimError("SCIM_PATH_UNSUPPORTED", "invalidPath",
      { op, path: path || "(none)" });
  }
}

/** PATCH body: add / remove / replace members, displayName, externalId. */
export function parseGroupPatch(body: unknown): GroupPatch {
  if (!isObject(body) || !Array.isArray(body["schemas"]) ||
    !body["schemas"].includes(PATCH_SCHEMA) ||
    !Array.isArray(body["Operations"])) {
    throw scimError("SCIM_PATCH_BODY_INVALID", "invalidSyntax");
  }
  const patch: GroupPatch = { add: [], remove: [] };
  for (const operation of body["Operations"].slice(0, MAX_OPERATIONS)) {
    if (!isObject(operation)) {
      throw scimError("SCIM_OP_NOT_OBJECT", "invalidSyntax");
    }
    const op = String(operation["op"] ?? "").toLowerCase();
    if (!["add", "remove", "replace"].includes(op)) {
      throw scimError("SCIM_OP_UNKNOWN", "invalidSyntax",
        { op: String(operation["op"]) });
    }
    const raw = operation["path"];
    const path = typeof raw === "string" ? raw.trim() : "";
    applyOperation(patch, op, MEMBER_FILTER.test(path)
      ? path : path.toLowerCase(), operation["value"]);
  }
  return patch;
}

/** The members after a patch. */
export function patchedMembers(current: string[],
  patch: GroupPatch): string[] {
  const base = new Set(patch.replace ?? current);
  for (const id of patch.add) base.add(id);
  for (const id of patch.remove) base.delete(id);
  return [...base];
}

const GROUP_FILTER =
  /^\s*(displayName|externalId)\s+eq\s+"((?:[^"\\]|\\.){1,256})"\s*$/i;

/** `displayName eq "x"` or `externalId eq "x"`; null for no filter. */
export function parseGroupFilter(filter: string | null):
  { attribute: "displayName" | "externalId"; value: string } | null {
  if (!filter) return null;
  const match = GROUP_FILTER.exec(filter);
  if (!match) {
    throw scimError("SCIM_GROUP_FILTER_UNSUPPORTED", "invalidFilter");
  }
  return { attribute: match[1]!.toLowerCase() === "displayname"
    ? "displayName" : "externalId",
  value: match[2]!.replace(/\\(.)/g, "$1") };
}

export interface ScimGroupView {
  id: string;
  displayName: string;
  externalId: string | null;
  members: Array<{ id: string; name: string }>;
  createdAt: string;
  updatedAt: string;
}

export function scimGroup(group: ScimGroupView, base: string,
  withMembers = true) {
  return {
    schemas: [GROUP_SCHEMA],
    id: group.id,
    displayName: group.displayName,
    ...(group.externalId ? { externalId: group.externalId } : {}),
    ...(withMembers ? { members: group.members.map((m) =>
      ({ value: m.id, display: m.name, $ref: `${base}/Users/${m.id}` })) }
      : {}),
    meta: { resourceType: "Group", created: group.createdAt,
      lastModified: group.updatedAt,
      location: `${base}/Groups/${group.id}` },
  };
}
