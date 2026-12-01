/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "finswitch.connectors", "finswitch.filedrop", "finswitch.einvx",
  ],
  sections: [
    "fin-switch",
  ],
  reducers: [
    "fin-switch", "fin-switch-undo",
  ],
  stateKeys: [
    "finOn", "finLog", "nextFinEdit",
  ],
  slices: 1,
};
