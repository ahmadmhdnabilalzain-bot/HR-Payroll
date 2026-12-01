/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "mileage.setup",
  ],
  sections: [
    "mileage",
  ],
  reducers: [
    "mileage-save", "mileage-claim",
  ],
  stateKeys: [
    "mileageSettings", "mileageLines",
  ],
  slices: 1,
};
