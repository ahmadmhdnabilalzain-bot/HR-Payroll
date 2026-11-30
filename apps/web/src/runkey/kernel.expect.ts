/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "pay.start-run",
  ],
  sections: [
    "runkey",
  ],
  reducers: [
    "runkey-create", "runkey-void", "runkey-sign-off",
  ],
  stateKeys: [
    "runKey",
  ],
  slices: 1,
};
