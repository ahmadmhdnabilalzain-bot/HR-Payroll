/**
 * The demo's own midday-break setting, shown as a "demo setting" until
 * the company enters its own. Fictional: the dates sit inside the sample
 * roster so the page has days to show; they are not the law's dates.
 */
export const DEMO_SETTING = {
  from: "2026-11-02",
  to: "2026-11-30",
  start: "12:30",
  end: "15:00",
  heat: 41,
  /** The roster roles the company counts as outdoor work. */
  roles: ["ops", "ops-lead"],
} as const;

/** The roles a company can mark outdoor (the roster's own role keys). */
export const ROLE_KEYS = ["manager", "service", "teller", "payments",
  "ops", "ops-lead", "office"] as const;
