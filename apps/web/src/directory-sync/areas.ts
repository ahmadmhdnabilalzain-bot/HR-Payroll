import type { Area } from "../nav/types";

/**
 * Three pages under Setup: the switch, the connectors, the mapping and
 * the rules (Setup); the preview and sign-off (Run); and the run log.
 * HR and the General manager edit; IT signs off and applies, and sees
 * the rest read only. Identity fields only are ever shown.
 */
export const AREAS: readonly Area[] = [
  { id: "setup.directory-sync", section: "setup", group: "data",
    label: { en: "Directory sync", ar: "مزامنة الدليل" },
    status: "live", archetype: "custom", roles: ["hr", "gm", "it"],
    route: { section: "directory-sync", rest: ["setup"] },
    keywords: "directory sync connector demo directory a directory b " +
      "mapping groups seats conflict rules preview joiners leavers " +
      "disable dry run sign off staff number مزامنة الدليل" },
  { id: "setup.directory-sync-run", section: "setup", group: "data",
    label: { en: "Directory preview and sign-off",
      ar: "معاينة مزامنة الدليل والتوقيع" },
    status: "live", archetype: "custom", roles: ["hr", "gm", "it"],
    route: { section: "directory-sync", rest: ["run"] },
    keywords: "directory sync preview sign off apply dry run create " +
      "update disable flags conflicts" },
  { id: "setup.directory-sync-log", section: "setup", group: "data",
    label: { en: "Directory sync run log", ar: "سجل مزامنة الدليل" },
    status: "live", archetype: "custom", roles: ["hr", "gm", "it"],
    route: { section: "directory-sync", rest: ["log"] },
    keywords: "directory sync run log history who did what append only" },
];
