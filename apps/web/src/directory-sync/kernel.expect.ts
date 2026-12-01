/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "setup.directory-sync", "setup.directory-sync-run",
    "setup.directory-sync-log",
  ],
  sections: [
    "directory-sync",
  ],
  reducers: [
    "dir-log",
  ],
  stateKeys: [
    "dirLog", "nextDir",
  ],
  slices: 1,
};
