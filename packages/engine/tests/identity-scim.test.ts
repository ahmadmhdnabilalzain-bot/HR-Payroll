import { describe, expect, it } from "vitest";
import { IDENTITY_AR, IDENTITY_EN } from "../src/identity";
import { parseGroupBody, parseGroupFilter, parseGroupPatch,
  patchedMembers, scimGroup } from "../src/identity/scim-groups";
import { PATCH_SCHEMA, parseFilter, parsePatch, parseUserBody,
  scimBool, scimErrorBody, scimUser } from "../src/identity/scim-user";

function fails(fn: () => unknown): { code: string; detail: object } {
  try {
    fn();
  } catch (e) {
    const x = e as { code: string; detail: object };
    return { code: x.code, detail: x.detail };
  }
  throw new Error("did not throw");
}

const patch = (...Operations: object[]) =>
  ({ schemas: [PATCH_SCHEMA], Operations });

describe("SCIM users", () => {
  it("formats a user resource", () => {
    const user = scimUser({ id: "u1", email: "a@zarqan.example",
      name: "Ali", active: true, externalId: "x9",
      createdAt: "2026-11-01T00:00:00.000Z",
      updatedAt: "2026-11-02T00:00:00.000Z" }, "https://h/scim/v2");
    expect(user).toMatchObject({ userName: "a@zarqan.example",
      externalId: "x9", active: true,
      meta: { location: "https://h/scim/v2/Users/u1" } });
  });
  it("parses a body with user name, name parts and string booleans", () => {
    expect(parseUserBody({ userName: "Ali@Zarqan.example",
      name: { givenName: "Ali", familyName: "Hassan" }, active: "False" }))
      .toMatchObject({ email: "ali@zarqan.example", name: "Ali Hassan",
        active: false });
  });
  it("falls back to the primary email and defaults to active", () => {
    expect(parseUserBody({ emails: [{ value: "b@zarqan.example",
      primary: true }] })).toMatchObject({ email: "b@zarqan.example",
      active: true });
  });
  it("refuses a body without a usable user name", () => {
    expect(fails(() => parseUserBody({})).code)
      .toBe("SCIM_USERNAME_REQUIRED");
    expect(fails(() => parseUserBody({ userName: "nope" })).code)
      .toBe("SCIM_USERNAME_INVALID");
    expect(fails(() => parseUserBody(null)).code)
      .toBe("SCIM_BODY_NOT_USER");
  });
  it("reads boolean strings", () => {
    expect(scimBool("True")).toBe(true);
    expect(scimBool("maybe")).toBeUndefined();
  });
  it("parses patch operations with and without a path", () => {
    expect(parsePatch(patch(
      { op: "Replace", path: "active", value: "False" },
      { op: "add", value: { displayName: "Ali H", title: "x" } })))
      .toEqual({ active: false, name: "Ali H" });
  });
  it("refuses remove and a wrong patch body", () => {
    expect(fails(() => parsePatch(patch({ op: "remove", path: "x" })))
      .code).toBe("SCIM_OP_UNSUPPORTED");
    expect(fails(() => parsePatch({})).code)
      .toBe("SCIM_PATCH_BODY_INVALID");
  });
  it("parses the two supported filters and refuses others", () => {
    expect(parseFilter('userName eq "a@zarqan.example"'))
      .toEqual({ attribute: "userName", value: "a@zarqan.example" });
    expect(parseFilter('EXTERNALID eq "7"'))
      .toEqual({ attribute: "externalId", value: "7" });
    expect(parseFilter(null)).toBeNull();
    expect(fails(() => parseFilter('active eq "true"')).code)
      .toBe("SCIM_FILTER_UNSUPPORTED");
  });
  it("builds an error body with status and scimType", () => {
    const e = fails(() => parsePatch(patch({ op: "remove" })));
    const err = Object.assign(new Error("x"), e);
    expect(scimErrorBody(err as never)).toEqual({
      schemas: ["urn:ietf:params:scim:api:messages:2.0:Error"],
      status: "400", detail: "Operation remove is not supported.",
      scimType: "invalidSyntax" });
  });
});

describe("SCIM groups", () => {
  it("parses a group body and removes duplicate members", () => {
    expect(parseGroupBody({ displayName: " Finance ", externalId: "e1",
      members: [{ value: "u1" }, { value: "u1" }, { value: "u2" }] }))
      .toEqual({ displayName: "Finance", externalId: "e1",
        members: ["u1", "u2"] });
  });
  it("refuses a group without a name", () =>
    expect(fails(() => parseGroupBody({ displayName: " " })).code)
      .toBe("SCIM_DISPLAYNAME_INVALID"));
  it("parses add, filtered remove and replace of members", () => {
    const p = parseGroupPatch(patch(
      { op: "Add", path: "members", value: [{ value: "u3" }] },
      { op: "Remove", path: 'members[value eq "u1"]' },
      { op: "Replace", path: "displayName", value: "Finance team" }));
    expect(p).toMatchObject({ add: ["u3"], remove: ["u1"],
      displayName: "Finance team" });
    expect(patchedMembers(["u1", "u2"], p).sort()).toEqual(["u2", "u3"]);
  });
  it("treats a remove of members without a value as clearing them", () => {
    const p = parseGroupPatch(patch({ op: "remove", path: "members" }));
    expect(patchedMembers(["u1"], p)).toEqual([]);
  });
  it("refuses an unsupported path", () =>
    expect(fails(() => parseGroupPatch(patch(
      { op: "add", path: "owner", value: "x" }))).code)
      .toBe("SCIM_PATH_UNSUPPORTED"));
  it("parses group filters with escaped quotes", () => {
    expect(parseGroupFilter('displayName eq "Fin \\"ops\\""'))
      .toEqual({ attribute: "displayName", value: 'Fin "ops"' });
  });
  it("formats a group with and without members", () => {
    const view = { id: "g1", displayName: "Finance", externalId: null,
      members: [{ id: "u1", name: "Ali" }],
      createdAt: "2026-11-01T00:00:00.000Z",
      updatedAt: "2026-11-01T00:00:00.000Z" };
    expect(scimGroup(view, "https://h/scim/v2").members)
      .toEqual([{ value: "u1", display: "Ali",
        $ref: "https://h/scim/v2/Users/u1" }]);
    expect(scimGroup(view, "https://h", false)).not.toHaveProperty(
      "members");
  });
});

describe("identity messages", () => {
  const keys = (m: Record<string, string>) => Object.keys(m).sort();
  const holes = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort();
  it("has the same keys and placeholders in English and Arabic", () => {
    expect(keys(IDENTITY_AR)).toEqual(keys(IDENTITY_EN));
    for (const k of keys(IDENTITY_EN)) {
      expect(holes(IDENTITY_AR[k]!)).toEqual(holes(IDENTITY_EN[k]!));
    }
  });
});
