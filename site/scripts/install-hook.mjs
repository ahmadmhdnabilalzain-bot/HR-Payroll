/**
 * Installs the site's pre-commit hook into .git/hooks (or the hooks folder
 * of a worktree). It never touches the product's root tooling and never
 * overwrites a hook it did not write. Runs from `pnpm install` (prepare);
 * `pnpm hooks:install` runs it by hand.
 */
import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

export const HOOK_MARKER = "# mubinflow-site pre-commit (written by site/scripts/install-hook.mjs)";

const HOOK = `#!/bin/sh
${HOOK_MARKER}
root=$(git rev-parse --show-toplevel) || exit 1
# On a branch without site/ there is nothing to check.
cd "$root/site" 2>/dev/null || exit 0
exec node scripts/pre-commit.mjs
`;

/**
 * @param {string} hooksDir
 * @param {{ ci?: boolean }} [options]
 * @returns {"installed" | "already installed" | "foreign hook present" | "skipped in CI"}
 */
export function installHook(hooksDir, options = {}) {
  if (options.ci === true) return "skipped in CI";
  const file = join(hooksDir, "pre-commit");
  if (existsSync(file)) {
    return readFileSync(file, "utf8").includes(HOOK_MARKER) ? "already installed" : "foreign hook present";
  }
  mkdirSync(hooksDir, { recursive: true });
  writeFileSync(file, HOOK);
  chmodSync(file, 0o755);
  return "installed";
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    const hooksDir = execFileSync("git", ["rev-parse", "--git-path", "hooks"], { encoding: "utf8" }).trim();
    const result = installHook(hooksDir, { ci: process.env.CI !== undefined });
    console.log(`pre-commit hook: ${result}`);
    if (result === "foreign hook present") {
      console.error("A different pre-commit hook exists; it was left alone. Add the site check to it by hand.");
    }
  } catch {
    // Not a git checkout (a source archive): nothing to install.
    console.log("pre-commit hook: skipped (not a git checkout)");
  }
}
