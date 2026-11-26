import { TALENT_DEFAULTS, TALENT_DEFAULTS_NOTE } from "./talent-settings";

/** Example ids for Plan 10's records. All invented. */
export const TALENT_IDS = {
  scale: "00000000-0000-4000-8000-000000000a01",
} as const;

const AT = "2026-03-01T08:00:00Z";

const scale = {
  id: TALENT_IDS.scale, name: "Five levels",
  levels: [
    { value: 1, label: "Needs improvement" },
    { value: 2, label: "Developing" },
    { value: 3, label: "Meets expectations" },
    { value: 4, label: "Exceeds expectations" },
    { value: 5, label: "Outstanding" },
  ],
  status: "active", inUse: false, createdAt: AT,
};

/** One valid example per Plan 10 response schema. */
export const TALENT_EXAMPLES: Readonly<Record<string, unknown>> = {
  TalentSettings: { ...TALENT_DEFAULTS, version: 0,
    note: TALENT_DEFAULTS_NOTE },
  RatingScale: scale,
  RatingScaleList: { items: [scale] },
};
