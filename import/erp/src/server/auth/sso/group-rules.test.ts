import { describe, expect, it } from "vitest";
import { chooseMapping, decideGroupRole, type GroupMapping } from "./group-rules";
import { oidcGroups, samlGroups } from "./group-claims";

const finance: GroupMapping = {
  id: "m1",
  groupValue: "AAAA-finance",
  label: "Finance",
  roleId: "role-accountant",
  priority: 10,
};
const managers: GroupMapping = {
  id: "m2",
  groupValue: "BBBB-managers",
  label: "Managers",
  roleId: "role-manager",
  priority: 50,
};
const store: GroupMapping = { id: "m3", groupValue: "CCCC-store", label: "Store", roleId: "role-store", priority: 10 };
const all = [finance, managers, store];

describe("choosing the mapped group", () => {
  it("picks nothing when the person is in no mapped group", () => {
    expect(chooseMapping(all, ["zzz", "other"])).toBeNull();
    expect(chooseMapping(all, [])).toBeNull();
  });
  it("matches whole values only, ignoring letter case and spaces", () => {
    expect(chooseMapping(all, [" aaaa-FINANCE "])?.id).toBe("m1");
    expect(chooseMapping(all, ["AAAA"])).toBeNull();
  });
  it("picks the highest priority, then the group value in order", () => {
    expect(chooseMapping(all, ["AAAA-finance", "BBBB-managers"])?.id).toBe("m2");
    expect(chooseMapping(all, ["CCCC-store", "AAAA-finance"])?.id).toBe("m1");
  });
});

const base = { chosen: null, membershipRoleId: null, grantedRoleId: null, fallbackRoleId: "role-none", overage: false };

describe("deciding the role change", () => {
  it("grants the mapped role, also to a person without access to the company yet", () => {
    expect(decideGroupRole({ ...base, chosen: finance })).toEqual({ kind: "grant", mapping: finance });
    expect(decideGroupRole({ ...base, chosen: finance, membershipRoleId: "role-none" })).toEqual({
      kind: "grant",
      mapping: finance,
    });
  });
  it("changes the role when the person moved to another mapped group", () => {
    const state = { ...base, chosen: managers, membershipRoleId: "role-accountant", grantedRoleId: "role-accountant" };
    expect(decideGroupRole(state)).toEqual({ kind: "grant", mapping: managers });
  });
  it("does nothing when the role is already the mapped one", () => {
    expect(
      decideGroupRole({
        ...base,
        chosen: finance,
        membershipRoleId: "role-accountant",
        grantedRoleId: "role-accountant",
      }),
    ).toEqual({ kind: "none" });
  });
  it("takes the role away when the person left every mapped group", () => {
    const state = { ...base, membershipRoleId: "role-accountant", grantedRoleId: "role-accountant" };
    expect(decideGroupRole(state)).toEqual({ kind: "revoke", toRoleId: "role-none" });
    expect(decideGroupRole({ ...state, fallbackRoleId: null })).toEqual({ kind: "revoke", toRoleId: null });
  });
  it("never takes away a role an administrator gave by hand", () => {
    expect(decideGroupRole({ ...base, membershipRoleId: "role-cfo" })).toEqual({ kind: "none" });
  });
  it("only forgets the group origin when an administrator changed the role since", () => {
    expect(decideGroupRole({ ...base, membershipRoleId: "role-cfo", grantedRoleId: "role-accountant" })).toEqual({
      kind: "forget",
    });
  });
  it("grants nothing on a groups overage, and takes a group-given role away (fail closed)", () => {
    expect(decideGroupRole({ ...base, chosen: managers, overage: true })).toEqual({ kind: "none" });
    const held = {
      ...base,
      chosen: finance,
      membershipRoleId: "role-accountant",
      grantedRoleId: "role-accountant",
      overage: true,
    };
    expect(decideGroupRole(held)).toEqual({ kind: "revoke", toRoleId: "role-none" });
  });
});

describe("group claims", () => {
  it("reads Entra groups and app roles, and the overage marker", () => {
    expect(oidcGroups({ groups: ["g1", "g2"], roles: ["Approver"] })).toEqual({
      groups: ["g1", "g2", "Approver"],
      overage: false,
    });
    expect(oidcGroups({ hasgroups: true })).toEqual({ groups: [], overage: true });
    expect(oidcGroups({ _claim_names: { groups: "src1" }, _claim_sources: {} })).toEqual({ groups: [], overage: true });
    expect(oidcGroups({ groups: [1, null, " g3 "] })).toEqual({ groups: ["g3"], overage: false });
  });
  it("reads AD FS group and role attributes", () => {
    const profile = {
      "http://schemas.microsoft.com/ws/2008/06/identity/claims/groups": ["S-1-5-21-1", "S-1-5-21-2"],
      "http://schemas.microsoft.com/ws/2008/06/identity/claims/role": "ERP Finance",
    };
    expect(samlGroups(profile)).toEqual({ groups: ["S-1-5-21-1", "S-1-5-21-2", "ERP Finance"], overage: false });
    expect(samlGroups({ "http://schemas.microsoft.com/claims/groups.link": "https://graph" }).overage).toBe(true);
  });
});
