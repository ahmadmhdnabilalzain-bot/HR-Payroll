# Flow fixer (browser tests broken by the restyle)

Read docs/briefs/WORKER-RULES.md and docs/briefs/RESTYLE.md on this
branch FIRST: every rule in them applies. No sub-agents. Do NOT use
send_message. No pull request, no deploy. Push only to your own branch.

## Base

    git fetch origin claude/design-joined-c
    git checkout -B <your branch> origin/claude/design-joined-c
    pnpm install --frozen-lockfile

## What happened

The pages were restyled into the new design. The restyle was meant to
change the LOOK only. Some browser tests (apps/web/e2e/*.spec.ts) that
passed before now fail, which means the restyle changed something a
person or a screen reader relies on. Your brief lists failing specs.

For each one, find what the restyle changed, and put it back in the
PRODUCT code, keeping the new look. Typical causes seen so far:

- A box (section, card) was given the same accessible name as the
  field inside it, so a label now names two things ("resolved to 2
  elements"). A container must not carry a field's label: give the
  container its own heading or no name; the field keeps the label.
- A control lost its label, its role, its `data-testid`, or was
  replaced by a different kind of control (a select became buttons, a
  button became a link).
- Text that the test waits for was dropped, reworded or moved behind a
  tab or a closed section.
- With amounts hidden, a figure now shows (a money figure must be
  masked exactly as before the restyle: this is a privacy rule).
- Heading levels now skip (h1 then h3), or a page scrolls sideways.
- On the phone, a sticky bar or a sheet now covers the control.

To see what the page was before, compare with the branch that has the
same features in the OLD look:

    git fetch origin claude/release-candidate-3
    git diff origin/claude/release-candidate-3 HEAD -- <the page's file>

NEVER edit a spec, a helper under apps/web/e2e, a unit test, a golden
file, an allow-list or a baseline. If you are sure a spec is wrong and
the product is right, do not touch it: explain why in the report.
Keep every figure, guard and refusal exactly as it is. You may edit
the folders that draw the failing pages; never apps/web/src/ui, shell,
nav, demo, theme or i18n (if the cause is there, report it and go on).

## Proving it

From apps/web: `node scripts/e2e-shard.mjs serve` (note the port), then
run each failing test by file and title, desktop and phone, with a
9-minute limit, in the FOREGROUND:

    E2E_BASE_URL=http://localhost:<port> pnpm exec playwright test \
      --trace off --workers=1 e2e/<file>.spec.ts -g "<title>"

After a code change the server must serve the new build: stop it
(`node scripts/e2e-shard.mjs stop`) and serve again. Run the whole
spec file once at the end to be sure nothing else in it broke.

Also run: `pnpm -r typecheck`; `pnpm lines`; from apps/web the unit
tests that name the folders you changed (batches under 8 minutes; NOT
the whole suite). Do not run whole shards, the link walk or golden.

## Report

Commit `docs/verification/flowfix-<ID>.md` and push. First line:
`STATUS: DONE` or `STATUS: NOT DONE: <why>`. One row per failing test:
what the restyle had changed, what you put back (file), and the test's
result now on desktop and phone. Then the real exit codes. Commit and
push after each spec so partial work is kept.
