/**
 * The site's pre-commit hook: type check, lint and the unit tests related
 * to the staged files under site/. There is no switch to skip it and no
 * environment variable read here; a failing step prints its own output and
 * stops the commit. (Git itself still lets `git commit --no-verify` past
 * every hook; the same checks run again in CI, .github/workflows/site.yml.)
 */
import { execFileSync, spawnSync } from "node:child_process";
import { plan } from "./hook-plan.mjs";

const staged = execFileSync("git", ["diff", "--cached", "--name-only", "--diff-filter=ACMR"], {
  encoding: "utf8",
})
  .split("\n")
  .filter(Boolean);

for (const step of plan(staged)) {
  console.log(`site pre-commit: ${step.name}`);
  const run = spawnSync("pnpm", step.args, { stdio: "inherit", shell: process.platform === "win32" });
  if (run.status !== 0) {
    console.error(`\nsite pre-commit: "${step.name}" failed (pnpm ${step.args.join(" ")}). Commit stopped.`);
    process.exit(1);
  }
}
