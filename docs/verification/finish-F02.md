STATUS: DONE

# Restyle finisher F02: apps/web/src/setup

Branch: claude/finish-f02 (base origin/claude/design-joined-c). No pull
request, no deploy, no send_message.

## Measure (modaudit.py)

| Folder | Class before | Class after | Old CSS files before | After |
| --- | --- | --- | --- | --- |
| setup (whole folder) | MIXED | NEW | 14 | 0 |

Every sub-folder was done in its own commit (one per folder):

| Sub-folder | Commit | CSS files changed | Pages looked at (1440 and 390) | Still old and why |
| --- | --- | --- | --- | --- |
| home | b48a3eb7 | home/SetupHome.module.css | #/setup (both) | nothing |
| access | 04b59db8 | access/access.module.css, access/hookAccess.module.css; Users.tsx, Data.tsx, Connections.tsx wrap lists in kit Card | #/setup/access/users, #/setup/connections/keys, #/setup/data/import (both) | nothing |
| auditor | 888d6122 | auditor/AuditorAccess.module.css | #/setup/auditor (both) | nothing |
| erp | 6e3ae2f1 | erp/erp.module.css | #/setup/erp/erp, #/setup/erp/gl (both) | nothing |
| signing | 64bf8efc | signing/signing.module.css | #/setup/who-signs (1440) | nothing (see issue 1) |
| rule-change | 64bf8efc | rule-change/rule-change.module.css | #/setup/rule-change (both) | nothing |
| structure | 8d915b37 | structure/structure.module.css | #/setup/structure/grades (both) | nothing |
| wps-route | 8d915b37 | wps-route/wps-route.module.css | #/setup/wps-route (1440) | nothing |
| more | 9c149842 | more/more.module.css | #/setup/more/calendar (1440) | nothing |
| rules | 2a393816 | rules/rules.module.css | #/setup/rules/hours (1440), privacy shot not used | nothing |
| migration | 996bc8d8 | migration/migration.module.css | #/setup/migration/parallel (390) | nothing (see issue 3) |
| privacy | 9702ab4d | privacy/privacy.module.css | #/setup/privacy/register (390) | nothing |
| security | e98ce434 | security/ip.module.css | none: #/setup/security/ip shows "outside your view" for the signed-in seat (see issue 2) | not looked at |

## What changed

- Kit Card: the list panels in access (Users, Data, Connections) render
  inside a kit Card (`container` where the rows hold links or buttons,
  `informational` where they are text only). The private panel surface
  and radius are removed from access.module.css.
- Tokens only: the remaining `background: var(--color-surface)` sites
  were all controls (inputs, chips, switches, a search field, a person
  button, tab buttons). They now use `var(--color-raised)`. Hairline
  borders that used `var(--card-line)` now use `var(--color-divider)`.
  No `box-shadow`, `--elev-*` or `--card-line` remains in setup.
- No visible text, label, number, route, switch, guard or audit line
  changed. No string was added, so text-changes.md is unchanged.
- No test was changed, skipped, deleted or added. No golden file,
  allow-list or baseline entry was touched.
- Files changed are all inside apps/web/src/setup.

## Checks (real exit codes; run in the foreground)

| Check | Exit |
| --- | --- |
| pnpm -r typecheck (final run) | 0 |
| pnpm lines (final run, after rm -rf apps/web/e2e-progress) | 0 |
| vitest setup-home.test.ts (5 tests) | 0 |
| vitest setup-access, webhook-demo, webhook-gate, webhook-secret, sec5-secrets, sso-security (113 tests) | 0 |
| vitest boundaries, leak-routes, route-guard, module-state (32 tests) | 0 |
| vitest audit-room-wp22, seat-matrix, accountant (39 tests) | 0 |
| vitest erp-it-mask (2 tests) | 0 |
| vitest rule-change, esign-d5, esign-provider-state, setup-record (53 tests) | 0 |
| vitest setup-structure, wps-route, mock-wps-route, tenant-wps, pay-elements (48 tests) | 0 |
| vitest setup-rules, privacy-state, privacy-removal, crm-removal, support-render, support-state, support-one-map, connect-state, sign-in-secrets (69 tests) | 0 |
| node scripts/e2e-shard.mjs serve (preview build of this checkout) | 0 |
| modaudit.py (final) | 0; setup = NEW |

Only the unit files that name these folders were run, not the whole
suite. The e2e specs were not run, as the finisher brief does not ask
for them. Screenshots are kept out of git (they are in the session
scratchpad).

## Issues found, not fixed here

1. Who-signs page (#/setup/who-signs, desktop): the three sign-off
   blocks below the table ("Who signs off a payment run", "Who signs
   off a hiring request", "Leave salary advance: this company's limits")
   run to the right edge with no page gutter, unlike the table card
   above. They come from the hirepol and payrun modules, which the page
   embeds. Those folders are not mine, so the fix belongs to whoever
   owns them.
2. #/setup/security/ip shows "This page is outside your view" for the
   seat the screenshots use. The brief forbids changing who may open the
   page, so I could not look at its restyled layout. Please check it
   with a seat that can open it.
3. #/setup/migration/parallel at 390 px: the "Download" link sits above
   the page text, away from the title row. This was already like this
   before my change. The wide comparison table scrolls inside its own
   region, which the rules allow.
4. Outside my folders: nothing needed. No shared file (ui, shell, nav,
   demo, i18n) was touched.
