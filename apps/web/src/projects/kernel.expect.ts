/** What this module adds, read by kernel-registry.test.ts. */
export default {
  areas: [
    "time.projects", "time.project-resources",
  ],
  sections: [
    "projects",
  ],
  reducers: [
    "prj-create", "prj-phase", "prj-assign", "prj-unassign", "prj-status",
  ],
  stateKeys: [
    "prjMade", "prjPhases", "prjStaff", "prjGone", "prjStatus", "prjSeq",
  ],
  slices: 1,
};
