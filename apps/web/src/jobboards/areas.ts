import type { Area } from "../nav/types";

/** The two screens' navigation areas: both HR and the General manager,
 * and both hidden while the switch is off (the area ids start with
 * "hireplus.boards."). The list is `#/job-boards`; the report is
 * `#/job-boards/report`. A position's posting has no area of its own:
 * it is reached from the list. */
export const AREAS: readonly Area[] = [
  { id: "hireplus.boards.list", section: "people", group: "hiring",
    label: { en: "Job boards (Demo connectors)",
      ar: "لوحات الوظائف (موصلات تجريبية)" },
    status: "live", archetype: "custom", roles: ["hr", "gm"],
    route: { section: "job-boards" },
    keywords: "job boards demo connectors publish update close applications " +
      "posting advert" },
  { id: "hireplus.boards.report", section: "people", group: "hiring",
    label: { en: "Report by board", ar: "تقرير حسب اللوحة" },
    status: "live", archetype: "custom", roles: ["hr", "gm"],
    route: { section: "job-boards", rest: ["report"] },
    keywords: "job boards report cost per application demo connector" },
];
