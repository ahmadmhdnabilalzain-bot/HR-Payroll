/**
 * What the pre-commit hook runs for a set of staged files. Pure: no
 * process, no file system, so it is unit-tested (tests/unit/hook.test.ts).
 * Paths come from git relative to the repository root; only files under
 * site/ count, and they are passed on relative to site/.
 */
const SOURCE = /\.(ts|mjs|js|astro)$/;
const TYPED = /\.(ts|mjs|js|astro|json|jsonc)$/;

/** @param {string[]} staged */
export function plan(staged) {
  const files = staged.filter((f) => f.startsWith("site/")).map((f) => f.slice("site/".length));
  const source = files.filter((f) => SOURCE.test(f));
  const steps = [];
  if (files.some((f) => TYPED.test(f))) {
    steps.push({ name: "types", args: ["typecheck"] });
  }
  if (source.length > 0) {
    steps.push({ name: "lint", args: ["exec", "eslint", "--max-warnings=0", ...source] });
    steps.push({
      name: "unit tests",
      args: ["exec", "vitest", "related", "--run", "--passWithNoTests", ...source],
    });
  }
  return steps;
}
