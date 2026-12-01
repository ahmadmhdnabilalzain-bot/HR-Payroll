# gate-run7-hrd2: failopen-hr-desktop shard 2/3

Result: **FAIL** (8 passed, 1 failed)

- Commit: 25d47db30efde334521cd2d9ecb14dd38ac2039f (origin/claude/stage1-candidate)
- List counts: 1/3 = 10, 2/3 = 9, 3/3 = 9, unsharded = 28. Sum 10+9+9 = 28 OK; part 2/3 non-empty.
- Command: pnpm e2e:shard failopen-hr-desktop --workers=2 -- --trace off --shard=2/3
- Duration: 572s (~9.5 min)

## Failure
`[desktop] e2e/failopen.spec.ts:409:7 fail-open absent hr 1366x768 part 13 of 28` (3.4m)

First error:
```
Error: expect(received).toEqual(expected)
- Array []
+ Array [
+   "hr 1366x768 #/people [covered] a._tab_10c88_9 \"People care\" under a._btn_1s9kd_4 \"Add employee\"",
+ ]
> 417 | expect(found).toEqual([]);
```
Passed: parts 12, 14, 15, 16, 17, 18, 19 and one more in the shard (8 total).
