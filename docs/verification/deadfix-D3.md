STATUS: DONE

# Dead-click fix D3 (page sections: setup, it, home)

Branch: `claude/deadfix-d3`, base `origin/claude/design-joined-c`
(ddb57da3). Source failures: runner reports `docs/verification/runs5/g1`
to `g10` on `claude/run5-g1` to `claude/run5-g10`.

## Dead boxes fixed

Kind: 1 = opens its own page or list; 2 = holds other controls (container);
3 = information only (data-static).

| Page | Box | Kind | Why | What it opens now |
|---|---|---|---|---|
| #/home (IT seat) | Connections tile, with its hook chips ("Working", "Failing") | 3 | The IT seat may not open the webhook pages (`setup.hooks` gives no link), so the tile is information only. It had no mark, so the walk read it as a dead tile and the chips inside it as dead figures. The mark was never on this tile in git history: the restyle commit 0358c588 built it from StatTile without one. | Nothing. The tile carries `data-static` when it has no link. |
| #/home (IT seat) | Review, API keys and Import tiles, when their area has no link for the seat | 3 | Same rule as Connections, applied to the other three tiles. A seat that has the link is unchanged. | Unchanged where a link exists. |
| #/it/report | "By status" rows (Waiting for sign-off, and the other statuses) | 1 | Each count is made from the IT request queue. | `#/it/requests`, the same route the report's back link uses, for the same roles (it, hr, gm). |
| #/setup/rules/leave | Annual leave: "At least, by law", "First year", "Leave year" | 1 | Each is a rule with its own record page. | `#/setup/rules/packs/<pack>:<key>`, the link the rule list builds. |
| #/setup/rules/leave | Leave types other than annual: Sick leave, Maternity leave and the rest | 3 | A leave type has no page of its own in Setup. The row shows the type's rule text. | Nothing; the row is information (`data-static`). Judgement call: see note 2. |
| #/setup/rules/hours | Working hours: Normal week, Longest stretch, Breaks in a day, Week runs | 1 | Each is a rule with a record. | `#/setup/rules/packs/<pack>:<key>`. |
| #/setup/rules/hours | Overtime pay: Night hours, Shift workers at night | 1 | Each is a rule with a record. | Their rule record. |
| #/setup/rules/holidays | Work on a holiday: Compensated | 1 | Rule with a record. | Its rule record. |
| #/setup/rules/holidays | Ramadan: "Ramadan dates" (None loaded) | 3 | No Ramadan date is loaded and no page lists dates; the row says so. | Nothing; information (`data-static`). |

Also changed, not in the failing list (same rule, see note 1): on every
Setup rules page, a rule row in a group with no editable row now opens its
record, and a group with a row that opens is a container, not information.
Affected groups include Sick leave, Maternity leave, How leave is paid,
Limits, End-of-service, Deductions and the salary file settings.

## Notes for the controller

1. Setup rules (`apps/web/src/setup/rules/RuleSettings.tsx`). Rule rows link
   with `hrefOf("setup", "rules", "packs", "<pack>:<key>")`, the builder
   `RuleList` and `RuleChange` use. The record page sits in the same
   `setup-rules` area (roles hr, gm) as the leave, hours and holidays pages,
   so the seats that open a rules page open its record. No guard changed.
   Editable rows keep their sheet; a row never opens a sheet and a link.
2. Leave types. The brief's note asks for the same link as the siblings. In
   this page the only sibling that opens is the editable annual leave row,
   which opens an edit sheet, and no leave type has a page to link to. I marked
   the other leave types as information. If a leave-type page is wanted, the
   controller should name its route and I will link them.
3. No visible text was added, so the golden files do not move.
4. Kit files (`ui/kit`, `ui/RowLink`) were not touched.

## Checks (real exit codes)

| Check | Command | Exit |
|---|---|---|
| Typecheck | `pnpm -r typecheck` | 0 |
| Line length | `pnpm lines` | 0 |
| Unit, setup and home | `pnpm vitest run tests/unit/setup-rules.test.ts tests/unit/setup-record.test.ts tests/unit/setup-home.test.ts tests/unit/setup-structure.test.ts tests/unit/home-links.test.ts tests/unit/home-board.test.ts` | 0 (6 files, 54 tests passed) |
| Unit, folders that import home, setup and IT | `pnpm vitest run` on item-page, assets-reflect, waiting-count, team-agree, hiring, ledger, pos-reflect, walkfix8-notices, recruiting, expense-chain, kernel-registry, governance-web | 0 (12 files, 183 tests passed) |

Walk: `node scripts/e2e-shard.mjs serve` with `E2E_PORT=4273`, then
`E2E_BASE_URL=http://localhost:4273 pnpm exec playwright test --trace off
--project=desktop --workers=1 e2e/no-dead-clicks.spec.ts -g "<title>"`.
The server was stopped afterwards.

| Walk (desktop) | Tests | Exit | Result |
|---|---|---|---|
| `it: Home counts, names and statuses open something` (and the same test for najma, mirsal and elnilein, IT seats) | 4 | 0 | 4 passed |
| `nothing that looks pressable is dead [home+intel+intranet+it]` (IT seats, all four tenants) | 4 | 0 | 4 passed |
| `nothing that looks pressable is dead [setup 1/2]` and `[setup 2/2]` (hr, gm, it, for all four tenants) | 24 | 0 | 24 passed |

Before the fix, the same walks failed: IT Home (Connections, 3 dead), IT
home and report (`[home+intel+intranet+it]`, 2 dead and the report tile) and
Setup (`[setup 1/2]` 17 dead, `[setup 2/2]`), per the runner reports.
