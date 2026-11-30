/**
 * Pay file lifecycle audit keys (spec 10.1): the step and rule as
 * words, counts, and the first file by id. Never a reference, an
 * amount, a reason text, an account or a name.
 */
type Check = (v: unknown) => boolean;

const isInt = (v: unknown) => Number.isSafeInteger(v);
const oneOf = (values: readonly string[]): Check => (v) =>
  typeof v === "string" && values.includes(v);

export const FILE_LIFE_AUDIT_CHECKS: Record<string, Check> = {
  lifeStep: oneOf(["issued", "results", "reconciled", "closed"]),
  lifeRule: (v) => typeof v === "string" && /^[a-z][a-z-]{0,39}$/.test(v),
  returnedCount: isInt,
  firstFile: (v) => typeof v === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(v),
};
