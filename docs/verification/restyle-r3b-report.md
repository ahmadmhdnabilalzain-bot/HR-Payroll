STATUS: NOT DONE: no-dead-clicks reports two dead-link findings on screens I own (directory-sync off-state links) and one on docread (outside my folders); conformance rows not updated

# Restyle report, ID r3b (branch claude/restyle-r3b, base a8cfc09f)

Scope: apps/web/src/sso, apps/web/src/directory-sync, apps/web/src/b6/switches (Page.tsx), and shell/UaePassSignIn.tsx and shell/SmsCodeStep.tsx. Markup and CSS only. No logic, guard, state, timer, attempt limit, audit line or visible string changed.

## Commits (pushed)

| Commit | Folder |
| --- | --- |
| 1d0453ff | shell: UaePassSignIn.tsx, SmsCodeStep.tsx (+ CSS modules) |
| 5d3717d0 | sso: SsoSetup.tsx, DemoIdp.tsx, sso.module.css |
| ba7a9f06 | directory-sync and b6/switches together (one commit, not one each as the brief asks) |

## Screens

| Screen (page address) | File | Kit template and components | Done |
| --- | --- | --- | --- |
| #/setup/access/sso | sso/SsoSetup.tsx, sso/DemoIdp.tsx | PageHead, Card (section, container, informational, tinted), SectionHeader, ui/Button | yes |
| #/directory-sync/setup | directory-sync/SetupPage.tsx, sync.module.css | PageHead, PageFoot, Card (container, flat, tinted), SectionHeader, StatusChip not used here | yes |
| #/directory-sync/run | directory-sync/RunPage.tsx | Card (container, informational, flat), SectionHeader, StatusChip | yes |
| #/directory-sync/log | directory-sync/LogPage.tsx | Card (informational, container), table in a scroll region | yes |
| #/b6/switches | b6/switches/Page.tsx, switches.module.css | PageHead, Card (container, flat), IconChip, StatusChip, icons from ui/kit/icons.ts | yes |
| Sign-in: UAE Pass block and SMS code step | shell/UaePassSignIn.tsx, shell/SmsCodeStep.tsx | Card (section, labelled), kit focus tokens on the code boxes | yes (CSS and markup only; checks untouched) |

## Strings added

None. No visible string added, removed or changed. text-changes.md not touched.

## Tests changed

None. Unit tests in these folders test logic, i18n or source text and still pass unchanged (sign-in-secrets.test.ts reads the demo-panel lines in SmsCodeStep.tsx, which are unchanged). golden files and e2e/golden not touched.

## Exit codes and checks

| Check | Result |
| --- | --- |
| pnpm -r typecheck | exit 0 (run after each folder) |
| pnpm lines | exit 0, "line length ok (max 80)" |
| vitest, sign-in-secrets, sign-in-gate | 19 passed |
| vitest, sso-security, c4-sso-flow, sso-flow, sign-in-gate | 64 passed |
| vitest, directory-sync, seat-switch-in-page | 22 passed |
| e2e desktop: c4-sso, directory-sync, b8-switches | 16 passed (E2E_BASE_URL=http://localhost:4180) |
| e2e phone: c4-sso, directory-sync, b8-switches, phone-no-sideways | 40 passed |
| e2e desktop: no-dead-clicks (broad run) | FAIL, see below |
| pnpm ui:conformance | not run; ui-conformance rows not updated |

Server: `node scripts/e2e-shard.mjs serve` with E2E_PORT=4180 (not 4173). The sideways check on the five screens at 390 px reported no page-level horizontal scroll.

## No-dead-clicks findings (not resolved)

1. #/directory-sync/setup links to #/directory-sync/run and #/directory-sync/log show "directory-sync is not on for your company" while the switch is off. The off-state card text and its path are unchanged in the diff, so this is most likely pre-existing. I did not run the base commit to confirm.
2. #/docread: the Drafts (0) empty tile is reported as dead. docread is outside my folders; not touched.

Both need a decision from the controller: whether off-state pages should count as dead links, and who owns docread.

## Screenshots

Folder: docs/design/visual-v2/restyle/r3b/ (viewport size, JPEG quality 70, each under 150 KB; looked at by me):

- sign-in-1440x900.jpg, sign-in-390x844.jpg
- sso-setup-1440x900.jpg, sso-setup-390x844.jpg (switch off by default, so the form is not shown)
- directory-sync-setup-1440x900.jpg, directory-sync-setup-390x844.jpg
- directory-sync-run-1440x900.jpg, directory-sync-run-390x844.jpg
- directory-sync-log-1440x900.jpg, directory-sync-log-390x844.jpg
- b6-switches-1440x900.jpg, b6-switches-390x844.jpg

Arabic and dark theme were not screenshotted.

## Needed outside my folders

- docread Drafts empty tile (no-dead-clicks finding).
- The sign-in screen (shell/SignIn.tsx) mounts DemoIdp, so its look changes with the sso restyle; not reviewed.
- talentx/switch/switch.module.css is still used by other pages; left untouched.
- ui-conformance baseline rows for these three screens need re-measuring (`pnpm ui:conformance`).

## Concerns

- The WORKER-RULES file says "do not restyle screens"; it is from an earlier build. This report follows the RESTYLE brief.
- sso-security.test.ts asserts heading("Identity provider") is null, which is vacuous because that heading does not exist. Not changed.
- Account picker in sso uses buttons styled as rows, with aria-pressed; no row-button primitive exists in the kit.
- Log scroll wrappers in directory-sync are not keyboard-focusable; the kit has no name to give them.
