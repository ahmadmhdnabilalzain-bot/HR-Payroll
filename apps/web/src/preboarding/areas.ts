import type { Area } from "../nav/types";

/** One page: HR's pre-boarding board, with the switch on top. */
export const AREAS: readonly Area[] = [
  { id: "preboarding.board", section: "people", group: "team",
    label: { en: "Pre-boarding", ar: "ما قبل الالتحاق" },
    status: "live", archetype: "LF", noIt: true, roles: ["hr", "gm"],
    route: { section: "preboarding", rest: ["board"] },
    keywords: "pre-boarding joiner papers passport visa emirates id " +
      "documents sign start date ما قبل الالتحاق" },
];
