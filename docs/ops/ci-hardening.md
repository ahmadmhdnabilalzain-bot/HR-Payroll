# CI hardening

What the added CI jobs do, their thresholds, how to read a failure,
and what they do not cover. These are automated checks of this
repository's code and dependencies. They are not an audit, a
penetration test, or evidence of compliance with any standard.

## Jobs (in .github/workflows/ci.yml)

### audit: dependency audit

- Runs `pnpm audit --prod --audit-level=high` (pnpm 10.28.0 flags;
  `--prod` audits dependencies and optionalDependencies only).
- Threshold: fails on a high or critical advisory. Moderate and low
  are printed by a first, informational step (`|| true`) and do not
  fail the job.
- If the registry audit endpoint is unreachable or errors, pnpm exits
  non-zero and the job fails. `--ignore-registry-errors` is
  deliberately not used, and scripts/hygiene.test.mjs forbids it.
- Read a failure: the log lists package, severity, advisory and the
  dependency path. Fix by upgrading, adding an `overrides` entry, or
  (if not exploitable here) `--ignore <CVE>` with a reason recorded
  in this file.
- Local run on 2026-11-30 (`pnpm audit --audit-level=high --prod`):
  exit 0, 1 moderate finding: minimatch, denial of service via
  globparts amplification, path
  `apps/mobile > expo > @expo/fingerprint > minimatch`, patched in
  >=11.0.1. Below the threshold, so the job passes; it is open and
  unresolved.

### sast: CodeQL and a grep gate

- `node scripts/code-gate.mjs` fails if shipped code (src/ trees of
  packages and apps, and deploy/ outside tests) uses `eval(`,
  `new Function(` or `child_process`. It is a line grep that skips
  comment lines; it misses indirect use. Allowed exceptions go in
  `ALLOW` in the script, with a reason. Tested by
  scripts/code-gate.test.mjs.
- CodeQL (`github/codeql-action` init and analyze, language
  javascript-typescript, `build-mode: none`) pinned to commit
  915412ff23e8b7659517e607487dbeae018f2934, the peeled commit of tag
  v4.39.5, resolved with
  `git ls-remote https://github.com/github/codeql-action
  refs/tags/v4.39.5 'refs/tags/v4.39.5^{}'`.
- Needs no account. `security-events: write` is granted on this job
  only. Results upload to the repository's code scanning; on a
  private repository without code scanning enabled the upload step
  fails visibly rather than being skipped.
- Read a failure: open the Security tab, Code scanning alerts, for the
  rule, path and flow. The job does not set a severity threshold of
  its own; repository code-scanning rules decide what blocks a merge.

### browser-smoke: Chromium against the built site

- `pnpm web:build`, then `vite preview` on port 4174 (not the
  4173 default of the e2e tooling), then one spec,
  `apps/web/e2e/smoke.spec.ts`, desktop project only:
  `playwright test e2e/smoke.spec.ts --project=desktop --workers=1
  --trace off`. It checks the page loads, titles, language switch
  and reset behaviour.
- Chromium is installed with `playwright install --with-deps
  chromium`; `~/.cache/ms-playwright` is cached by Playwright
  version (actions/cache v4.3.0, commit-pinned).
- Read a failure: the list reporter prints the assertion; the preview
  log is printed if the server did not answer in 30 seconds. The full
  e2e suite is not run in CI (see apps/web/scripts/e2e-shards.mjs).

### postgres image pinned by digest

- CI service and compose now use
  `postgres:16-bookworm@sha256:<digest>` with digest
  sha256:cd0e9518bda5f2ea667ff84d22795d089720c883f288e215d97ce57437e8ef37
  (CI previously used the floating `postgres:16`; it is now the
  bookworm variant, the one compose and the ops kit already used.)
- Obtained 2026-11-30 (UTC) from the registry, as the multi-arch
  OCI index (linux amd64, arm, arm64, 386, ppc64le):

  ```
  curl -s -D - -o /tmp/idx.json \
    -H "Accept: application/vnd.oci.image.index.v1+json" \
    https://mirror.gcr.io/v2/library/postgres/manifests/16-bookworm
  # docker-content-digest: sha256:cd0e9518...e8ef37
  sha256sum /tmp/idx.json   # same digest as the header
  ```

  The Docker Hub registry itself answered HTTP 429 (anonymous pull
  limit, ratelimit-remaining 0) from this network, so the digest came
  from Google's Docker Hub mirror. A digest names content, so it is
  the same index Docker Hub serves for that tag at that time; the
  body hash was checked locally. It was not cross-checked against
  Docker Hub directly. Re-check with
  `docker buildx imagetools inspect postgres:16-bookworm` where Hub
  is reachable.
- Updating: take the new index digest, change ci.yml and
  deploy/docker-compose.yml together, update this section.
  scripts/hygiene.test.mjs fails if they differ or are missing here.

## Not covered

- Not run locally: the jobs themselves (no `act`, no Actions runner),
  the CodeQL analysis, Chromium install and the smoke spec, and the
  service container start with the pinned digest.
- No dynamic scanning, container image scanning, secret scanning,
  licence checks, or SBOM. Advisory data comes only from the npm
  registry audit endpoint, so unreported issues are not found.
- Passing these jobs is not an audit, certification or compliance
  claim.
