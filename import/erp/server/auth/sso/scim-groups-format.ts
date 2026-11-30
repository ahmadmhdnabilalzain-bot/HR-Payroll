import { PATCH_SCHEMA, ScimError } from "./scim-format";

/**
 * SCIM 2.0 Groups messages (RFC 7643 section 4.2, RFC 7644 PATCH) as Microsoft Entra ID provisioning
 * sends them (SS-5). Pure: unit-tested in scim-groups.test.ts.
 */

export const GROUP_SCHEMA = "urn:ietf:params:scim:schemas:core:2.0:Group";
const MAX_MEMBERS = 5000;

export type GroupBody = { displayName: string; externalId: string | null; members: string[] };

export type GroupPatch = {
  displayName?: string;
  externalId?: string | null;
  add: string[];
  remove: string[];
  /** Members replaced as a whole (a Replace of "members", or a Remove of every member). */
  replace?: string[];
};

type Json = Record<string, unknown>;

const isObject = (value: unknown): value is Json => !!value && typeof value === "object" && !Array.isArray(value);

function memberIds(value: unknown): string[] {
  const list = Array.isArray(value) ? value : value === undefined || value === null ? [] : [value];
  const ids = list
    .map((m) => (isObject(m) ? m.value : m))
    .filter((v): v is string => typeof v === "string" && v.trim() !== "");
  if (ids.length > MAX_MEMBERS) throw new ScimError(400, "Too many members in one request.", "tooMany");
  return [...new Set(ids.map((v) => v.trim().slice(0, 64)))];
}

function displayNameOf(value: unknown): string {
  if (typeof value !== "string" || !value.trim() || value.length > 256)
    throw new ScimError(400, "displayName is required (at most 256 characters).", "invalidValue");
  return value.trim();
}

/** POST / PUT body. */
export function parseGroupBody(body: unknown): GroupBody {
  if (!isObject(body)) throw new ScimError(400, "The body must be a Group.", "invalidSyntax");
  const externalId =
    typeof body.externalId === "string" && body.externalId.trim() ? body.externalId.trim().slice(0, 256) : null;
  return { displayName: displayNameOf(body.displayName), externalId, members: memberIds(body.members) };
}

/** `members[value eq "id"]` names one member to remove. */
const MEMBER_FILTER = /^members\[\s*value\s+eq\s+"([^"]{1,64})"\s*\]$/i;

function applyMembers(patch: GroupPatch, op: string, value: unknown): void {
  if (op === "add") patch.add.push(...memberIds(value));
  else if (op === "replace") patch.replace = memberIds(value);
  else if (value === undefined) patch.replace = [];
  else patch.remove.push(...memberIds(value));
}

function applyOperation(patch: GroupPatch, op: string, path: string, value: unknown): void {
  const filtered = MEMBER_FILTER.exec(path);
  if (op === "remove" && filtered) {
    patch.remove.push(filtered[1]);
  } else if (path === "members") {
    applyMembers(patch, op, value);
  } else if (path === "displayname") {
    patch.displayName = displayNameOf(value);
  } else if (path === "externalid") {
    patch.externalId = typeof value === "string" ? value.trim().slice(0, 256) || null : null;
  } else if (path === "" && op !== "remove" && isObject(value)) {
    for (const [key, inner] of Object.entries(value)) applyOperation(patch, op, key.toLowerCase(), inner);
  } else {
    throw new ScimError(400, `Unsupported operation ${op} ${path || "(no path)"}.`, "invalidPath");
  }
}

/** PATCH body: Add/Remove/Replace of members, displayName and externalId. */
export function parseGroupPatch(body: unknown): GroupPatch {
  if (
    !isObject(body) ||
    !Array.isArray(body.schemas) ||
    !body.schemas.includes(PATCH_SCHEMA) ||
    !Array.isArray(body.Operations)
  ) {
    throw new ScimError(400, "The body must be a PatchOp.", "invalidSyntax");
  }
  const patch: GroupPatch = { add: [], remove: [] };
  for (const operation of body.Operations.slice(0, 200)) {
    if (!isObject(operation)) throw new ScimError(400, "Each operation must be an object.", "invalidSyntax");
    const op = String(operation.op ?? "").toLowerCase();
    if (!["add", "remove", "replace"].includes(op))
      throw new ScimError(400, `Unknown operation ${String(operation.op)}.`, "invalidSyntax");
    const path = typeof operation.path === "string" ? operation.path.trim() : "";
    applyOperation(patch, op, MEMBER_FILTER.test(path) ? path : path.toLowerCase(), operation.value);
  }
  return patch;
}

/** The members after a patch. */
export function patchedMembers(current: string[], patch: GroupPatch): string[] {
  const base = new Set(patch.replace ?? current);
  for (const id of patch.add) base.add(id);
  for (const id of patch.remove) base.delete(id);
  return [...base];
}

/** `displayName eq "x"` or `externalId eq "x"`; null for no filter. */
export function parseGroupFilter(
  filter: string | null,
): { attribute: "displayName" | "externalId"; value: string } | null {
  if (!filter) return null;
  const match = /^\s*(displayName|externalId)\s+eq\s+"((?:[^"\\]|\\.){1,256})"\s*$/i.exec(filter);
  if (!match) throw new ScimError(400, "Only displayName eq and externalId eq filters are supported.", "invalidFilter");
  return {
    attribute: match[1].toLowerCase() === "displayname" ? "displayName" : "externalId",
    value: match[2].replace(/\\(.)/g, "$1"),
  };
}

export type ScimGroupView = {
  id: string;
  displayName: string;
  externalId: string | null;
  members: Array<{ id: string; name: string }>;
  createdAt: Date;
  updatedAt: Date;
};

export function scimGroup(group: ScimGroupView, base: string, withMembers = true) {
  return {
    schemas: [GROUP_SCHEMA],
    id: group.id,
    displayName: group.displayName,
    ...(group.externalId ? { externalId: group.externalId } : {}),
    ...(withMembers
      ? { members: group.members.map((m) => ({ value: m.id, display: m.name, $ref: `${base}/Users/${m.id}` })) }
      : {}),
    meta: {
      resourceType: "Group",
      created: group.createdAt.toISOString(),
      lastModified: group.updatedAt.toISOString(),
      location: `${base}/Groups/${group.id}`,
    },
  };
}
