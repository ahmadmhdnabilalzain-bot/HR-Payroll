/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "regroles.register", "regroles.report", "regroles.list",
  ],
  sections: [
    "regulated-roles",
  ],
  itemKinds: [
    "regulated-role",
  ],
  fixKinds: [
    "regrole",
  ],
  reducers: [
    "regrole-signoff", "regrole-unsign", "regrole-list", "regrole-list-undo",
  ],
  stateKeys: [
    "regRoleSignoffs", "regRoleEdits", "nextRegRoleEdit",
  ],
  slices: 1,
};
