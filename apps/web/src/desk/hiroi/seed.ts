/**
 * Sample revenue figures for the demo, FICTIONAL, in fils per
 * department, offered by a button and then logged like anything a
 * person types. Revenue is never assumed: until a person enters a
 * figure (or uses these), the screen shows "Not given". Operations,
 * Compliance and the support departments are left out on purpose.
 */
export const SAMPLE_REVENUE_FILS: Readonly<Record<string, number>> = {
  "dept-retail": 800_000_000,
  "dept-corp": 600_000_000,
  "dept-credit": 240_000_000,
};
