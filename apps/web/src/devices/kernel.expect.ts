/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "time.devices", "time.device-punches",
  ],
  sections: [
    "devices",
  ],
  reducers: [
    "dev-add", "dev-edit", "dev-status", "dev-import", "dev-match",
    "dev-decline", "dev-reopen",
  ],
  stateKeys: [
    "punchDevices", "devicePunches", "deviceSeq",
  ],
  slices: 1,
};
