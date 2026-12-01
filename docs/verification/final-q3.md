# final-q3 verification gate

- Commit under test: `2b4b40dc1fd1c1323fedb9dfcadfdfb5a54077a0` (origin/claude/stage1-candidate)
- Run: `pnpm install --frozen-lockfile`, then in `apps/web` with `PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers`,
  each shard as `pnpm e2e:shard <name> -- --workers=4 --trace off`, one after the other.
- No product code, tests or scanners were changed.

| Shard | Listed | Passed | Failed | Skipped | Time |
|---|---|---|---|---|---|
| sweeps | 34 | 34 | 0 | 0 | 39 s (0.7 min) |
| session | 12 | 12 | 0 | 0 | 26 s (0.4 min) |
| resign | 14 | 6 | **1** | 7 | 16 s (0.3 min) |
| bulk | 6 | 3 | 0 | 3 | 8 s (0.1 min) |
| ledger | 36 | 31 | 0 | 5 | 38 s (0.6 min) |

Skipped tests are all in the `[phone]` project: resign 7 (everything phone), bulk 3, ledger 5
(demo-books x2, demo-claims, ledger-export, tax-returns "Hide amounts masks every figure").
In resign the skips are not explained by the log; they may be a project setting or a fallout of the desktop failure. Not investigated.

## Failure (resign shard)

Test: `[desktop] e2e/exit-sign.spec.ts:102` "another employee and the IT manager cannot open it"

First error (exit-sign.spec.ts:115, after `signInAs(page, "employee")` and `go(page, "#/exitdoc")`):

```
Error: expect(locator).toContainText(expected) failed
Locator: locator('main')
Expected substring: "No settlement document has been issued for you."
Received: "... Your settlement document Not issued yet Your settlement document appears here once HR issues it
  It is made when your leaving is recorded, and you read it here before you sign. How this page fills
  HR records your leaving. HR issues your settlement document. You read the lines and sign with your name."
Timeout: 5000ms
```

Rerun (whole `e2e/exit-sign.spec.ts` once, `--workers=4 --trace off`): identical failure, same line and message
(1 passed, 1 failed, 2 skipped, 15 s). **Reproducible, not a flake.**

Assessment (not verified by a fix): the page shows "Not issued yet", so no settlement figure is shown to the employee.
The expected sentence does not appear, which points to test copy that has drifted from the page text.
The assertion is a gate failure until the test or the page wording is aligned. Nothing was edited here.
