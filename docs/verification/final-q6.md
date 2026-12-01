# final-q6 verification (gate run, no code changed)

Commit: `2b4b40dc1fd1c1323fedb9dfcadfdfb5a54077a0` (origin/claude/stage1-candidate)
Command per shard: `pnpm e2e:shard <name> -- --workers=4 --trace off` (apps/web, PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers)

| Shard | Listed | Passed | Failed | Skipped | Minutes |
|---|---|---|---|---|---|
| golden | 2 | 0 | 2 | 0 | 5.2 (rerun 5.1) |
| devices | 4 | 0 | 4 | 0 | 0.03 (rerun 0.03) |
| scenarios | 46 | 46 | 0 | 0 | 0.9 |

**Not green: golden and devices both failed.**

## golden: 2 failed, same on rerun (not a flake)

Both tests are `e2e/golden-text.spec.ts:88:3`:
- `[desktop] the demo bank's text is unchanged: hr`
- `[desktop] the demo bank's text is unchanged: gm`

The rerun of the file (run once) failed the same two tests with the same diff. The app screens contain lines that the golden text files do not. Nothing in the golden is missing from the screens (`removed: []`). The spec stops at the text diff, so the headline figures (net 933,730.94, gross 938,680.94, file 908,430.94 with 25,300.00 held, Oct vs Sep -19,669.06, leaver 191,702.27, HR waiting 4) were **not** confirmed by this run.

Probable cause (not verified): the golden text files were not regenerated after screens gained the "Who you can ask" / "Pay months" blocks and the per-department roster lines, or those lines should not be there. A person has to decide which.

First error output (hr, first 20 of the added lines, as printed by the test):

```
  1) [desktop] › e2e/golden-text.spec.ts:88:3 › the demo bank's text is unchanged: hr ──────────────

Error: expect(received).toEqual(expected) // deep equality

- Expected  -  1
+ Received  + 22

  Object {
-   "added": Array [],
+   "added": Array [
+     "Who you can ask",
+     "November 2026: no run started yet",
+     "October 2026: no run started yet",
+     "Pay months",
+     "Compliance: 2 on the roster, no minimum set",
+     "Corporate banking: 5 on the roster, no minimum set",
+     "Credit and risk: 3 on the roster, no minimum set",
+     "Executive office: 2 on the roster, no minimum set",
+     "Finance: 2 on the roster, no minimum set",
+     "Human resources: 2 on the roster, no minimum set",
+     "Information technology: 2 on the roster, no minimum set",
+     "Operations: 5 on the roster, no minimum set",
+     "Retail and branches: 8 on the roster, no minimum set",
+     "Compliance: 2 on the roster, no minimum set",
+     "Corporate banking: 5 on the roster, no minimum set",
+     "Credit and risk: 3 on the roster, no minimum set",
+     "Executive office: 2 on the roster, no minimum set",
+     "Finance: 2 on the roster, no minimum set",
+     "Human resources: 2 on the roster, no minimum set",
+     "Information technology: 2 on the roster, no minimum set",
+   ],
    "removed": Array [],
  }

  114 |     const diff = got.filter((l) => !want.includes(l)).slice(0, 20);
  115 |     const gone = want.filter((l) => !got.includes(l)).slice(0, 20);
> 116 |     expect({ added: diff, removed: gone }).toEqual({ added: [],
      |                                            ^
  117 |       removed: [] });
  118 |     expect(got.length).toBe(want.length);
  119 |   });
    at /home/user/HR-Payroll/apps/web/e2e/golden-text.spec.ts:116:44

Error Context: test-results/golden-text-the-demo-bank-s-text-is-unchanged-hr-desktop/error-context.md

```

## devices: 4 failed, same on rerun (environment)

Tests:
- `devices.spec.ts:79 the checks flag a broken page and pass the sound parts`
- `devices.spec.ts:104 a bar with the safe-area padding passes`
- `devices.spec.ts:109 a right-to-left page cut off on the left is flagged`
- `devices.spec.ts:115 the phone walk measures Home and the palette`

First error for each: `browserType.launch: Executable doesn't exist at /opt/pw-browsers/webkit-2359/pw_run.sh`. The spec launches WebKit and this container has only Chromium (`/opt/pw-browsers`: chromium-1243, chromium_headless_shell-1243). This is a missing browser, not a code result. It needs a run where WebKit is installed. I did not install anything.

## scenarios: 46 passed

46 listed, 46 passed, 0 failed, 0 skipped, 53.7 s.

## Notes
- `--workers=4` after `--` goes to Playwright. The shard runner's own cap of 2 applies only to its `--workers=` flag.
- Logs: apps/web/e2e-progress/{golden,devices,scenarios}.log (git-ignored).
