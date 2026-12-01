STATUS: DONE: no live exposure, hardened

# Crews rule: check and fix (branch claude/fix-crews-rule)

## Summary

`crewsFor` and the crew move control were written as deny-lists. Every
seat except a line manager was handed all crews. Checked seat by seat:
every seat that the deny-list would wrongly serve is refused by the
shell's route guard, and the labour page gates refuse it too. So no
screen showed a seat crews it should not see.

One real gap was found and closed. A support sign-in carries the base
role `hr`, so a direct call to the item resolver for a crew record
(`resolveItem`, `labour`, `crew.<id>`) returned the full record with
staff names and paper expiry dates. No screen reaches that call today:
the only caller is the item page, which the shell renders only when the
route guard allows it, and the guard refuses labour items to a support
seat. The gap is closed in the resolver as well.

Nothing a visible seat sees has changed. Page access is unchanged.

## Seats

"Can open" is the shell route guard (`mayOpen`) for the crews page.
"Crews before" and "after" are the list `crewsFor` returns for that seat
(mirsal tenant, labour on). "Item before" and "after" are
`resolveItem(labour, crew.crew-yard)`.

| Seat | Can open crews page | Crews before | Crews after | Item crew-yard before | Item after |
|---|---|---|---|---|---|
| hr | yes | crew-yard, crew-dhaid, crew-plant | same three | ok | ok |
| gm | yes | crew-yard, crew-dhaid, crew-plant | same three | ok | ok |
| manager (emp-003) | yes (not trades) | crew-yard (own team) | crew-yard (own team) | denied | denied |
| employee | no | crew-yard, crew-dhaid, crew-plant | none | missing | missing |
| it | no | crew-yard, crew-dhaid, crew-plant | none | missing | missing |
| chairman (read-only gm) | no | crew-yard, crew-dhaid, crew-plant | none | missing | missing |
| support sign-in (role hr) | no | crew-yard, crew-dhaid, crew-plant | none | **ok (exposed at resolver)** | missing |

Trades page: open for hr and gm only, before and after. Papers page:
same seats as the crews page.

## Old or new

Old. The deny-list in `crewsFor` and `viewer.role !== "manager"` in
`Crews.tsx` came in with commit `6d729f34` (WIP: setup pages and sign-in
wiring). `origin/claude/stage1-candidate` has the same code, unchanged,
and contains that commit. No recent merge changed it.

## What changed

- `apps/web/src/desk/ctx.ts`: `Viewer` gets an optional `support` flag.
  `viewerOf` sets it when the state has a support sign-in. Nothing else
  reads it outside the labour model.
- `apps/web/src/labour/model.ts`:
  - `crewsFor` is an allow-list. A support sign-in and a read-only seat
    get `[]`. HR and the general manager get all crews. A manager gets
    the crews their people are in, scoped as before. Any other role gets
    `[]`.
  - `mayOpenCrews` and `mayOpenTrades` refuse a support sign-in.
  - New `mayMoveCrew`: HR and the general manager, with write access.
- `apps/web/src/labour/Crews.tsx`: the move control uses `mayMoveCrew`
  instead of `role !== "manager"`.
- New `apps/web/tests/unit/labour-crews-seats.test.ts`.

Not changed: `mayOpen` / the route table, grants, nav areas, the
labour resolver code (it already calls `mayOpenCrews`), any screen text,
and anything under `apps/web/e2e/golden`.

## Tests

New file `tests/unit/labour-crews-seats.test.ts`, 10 tests:

- route guard opens each labour page for each seat as before
- HR and GM see every crew
- a line manager sees only their own crew
- employee, IT and the read-only chairman see no crews
- a support sign-in sees no crews though its role says hr
- a role the list does not name sees no crews
- crews page gate: HR, GM, manager only
- trades page gate: HR and GM only
- move gate: HR and GM only, never a manager
- item page: a crew or trade record opens for HR and GM only

Against the old code, 7 of these 10 fail (the 3 that pass are the
route-guard checks, whose behaviour is unchanged). No test was weakened,
skipped or deleted. No allow-list entries were added.

Existing: `tests/unit/labour.test.ts` and `tests/unit/route-guard.test.ts`
pass unchanged.

## Checks

| Check | Result |
|---|---|
| `pnpm install --frozen-lockfile` | exit 0 |
| `pnpm -r typecheck > /tmp/tc.log 2>&1; echo exit=$?` | exit=0 (log has no errors) |
| `rm -rf apps/web/e2e-progress` | exit 0 |
| `pnpm lines` | exit 0 ("line length ok (max 80)") |
| Unit: the 18 test files that import `desk/ctx` or touch labour, including the new file | exit 0; 18 files, 290 tests passed |

Not run: e2e specs and the golden shard. Nothing on screen or in the nav
changed, so the golden walk should not move. Run it before merge.

## Notes

- Pre-existing, unchanged: a line manager sees a crew in the list
  (`crewsFor`) but the crew item page is "denied" for them. This is the
  existing `mayView` rule for crew items and was left as it was.
- Read-only seats have base roles employee and gm only, so the new
  `readOnly` rule in `crewsFor` changes no seat that can see labour.
