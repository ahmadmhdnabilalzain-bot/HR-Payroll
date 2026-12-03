import { mkdtempSync, readFileSync, writeFileSync, existsSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { HOOK_MARKER, installHook } from "../../scripts/install-hook.mjs";
import { plan } from "../../scripts/hook-plan.mjs";

const names = (files: string[]) => plan(files).map((step) => step.name);

describe("pre-commit plan", () => {
  it("does nothing when no staged file is under site/", () => {
    expect(plan(["packages/api/src/x.ts", "README.md"])).toEqual([]);
  });

  it("does nothing for docs and images under site/", () => {
    expect(plan(["site/docs/spec.md", "site/public/og.png"])).toEqual([]);
  });

  it("runs type check, lint and unit tests for a changed source file", () => {
    expect(names(["site/functions/api/contact.ts"])).toEqual(["types", "lint", "unit tests"]);
  });

  it("lints only the changed lintable files, with paths relative to site/", () => {
    const lint = plan(["site/src/lib/a.ts", "site/src/pages/index.astro", "site/docs/x.md"]).find(
      (s) => s.name === "lint",
    );
    expect(lint?.args).toEqual(["exec", "eslint", "--max-warnings=0", "src/lib/a.ts", "src/pages/index.astro"]);
  });

  it("runs only the unit tests related to the changed files", () => {
    const unit = plan(["site/src/lib/a.ts"]).find((s) => s.name === "unit tests");
    expect(unit?.args).toEqual(["exec", "vitest", "related", "--run", "--passWithNoTests", "src/lib/a.ts"]);
  });

  it("a script change still type-checks and lints it", () => {
    expect(names(["site/scripts/build-functions.mjs"])).toEqual(["types", "lint", "unit tests"]);
  });

  it("ignores files outside site/ mixed into the same commit", () => {
    const lint = plan(["packages/api/src/x.ts", "site/src/lib/a.ts"]).find((s) => s.name === "lint");
    expect(lint?.args.at(-1)).toBe("src/lib/a.ts");
  });

  it("has no switch to skip it: the runner reads no environment variable", () => {
    const source = readFileSync(join(__dirname, "../../scripts/pre-commit.mjs"), "utf8");
    expect(source).not.toMatch(/process\.env/);
  });
});

describe("installHook", () => {
  const fresh = () => mkdtempSync(join(tmpdir(), "hooks-"));

  it("writes an executable pre-commit hook that runs the site's script", () => {
    const dir = fresh();
    expect(installHook(dir)).toBe("installed");
    const file = join(dir, "pre-commit");
    const text = readFileSync(file, "utf8");
    expect(text).toContain(HOOK_MARKER);
    expect(text).toContain("scripts/pre-commit.mjs");
    // Windows has no execute bit to check; Git for Windows runs the hook by its #! line.
    if (process.platform !== "win32") expect(statSync(file).mode & 0o111).not.toBe(0);
  });

  it("is idempotent for its own hook", () => {
    const dir = fresh();
    installHook(dir);
    expect(installHook(dir)).toBe("already installed");
  });

  it("refuses to overwrite a hook it did not write", () => {
    const dir = fresh();
    writeFileSync(join(dir, "pre-commit"), "#!/bin/sh\necho theirs\n");
    expect(installHook(dir)).toBe("foreign hook present");
    expect(readFileSync(join(dir, "pre-commit"), "utf8")).toContain("theirs");
  });

  it("does not create the hook when told it is running in CI", () => {
    const dir = fresh();
    expect(installHook(dir, { ci: true })).toBe("skipped in CI");
    expect(existsSync(join(dir, "pre-commit"))).toBe(false);
  });
});
