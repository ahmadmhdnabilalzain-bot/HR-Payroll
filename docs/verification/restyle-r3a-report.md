STATUS: NOT DONE: the full no-dead-clicks desktop run did not finish (killed at its 50-minute limit after about 240 tests); its failures are in pages outside this folder set (see below); the ui-conformance rows were not run; one webhook e2e test fails on a pre-existing assertion (see below).

## Screens (owned folders: setup/security, setup/access hook pages, feature-switch)

| Screen (address) | File(s) | Kit used | Done |
| --- | --- | --- | --- |
| #/feature-switches | feature-switch/FeatureRow.tsx, Switches.tsx, Refused.tsx, switch.module.css | Card (container, informational), SectionHeader | Yes |
| #/setup/security/ip | security/IpAllowList.tsx, ip.module.css | Card (container, informational), SectionHeader, shared Button | Yes |
| #/setup/security/sign-in-code | security/SmsCodeSetup.tsx, SmsCodeSetup.module.css | Card (container), SectionHeader | Yes |
| #/setup/security/uae-pass | security/UaePassSetup.tsx, UaePassSetup.module.css | Card (container) | Yes |
| #/setup/security/support | security/SupportAccess.tsx | Card, SectionHeader, StatusChip, shared Button | Partly: audit.module.css layout classes still used (outside folder) |
| #/setup/connections/hooks/new | access/HookAdd.tsx, access/hookAccess.module.css (new) | Card (container), SectionHeader | Yes |
| #/setup/connections/events | access/HookEvents.tsx | Card (informational) | Yes |
| hook signed check and receiver | access/HookSigned.tsx | Card, SectionHeader, StatusChip | Yes (no screenshot) |

Not touched: hookGate.ts and all other hook*.ts logic files, setup/security logic files (ip-state, signin-code-state, support-state, module.ts), feature-switch Gate.tsx, module.ui.tsx, words.ts.

## Strings added
None.

## Tests changed
None.

## Outside my folders (needs follow-up)
- FeatureRow is also rendered by esign-provider/SetupPage.tsx, esign-provider/Parts.tsx, directory-sync/SetupPage.tsx and notice-channels/SetupPage.tsx. Those pages now show the new row look. Their owners should check them at 390 px and 1440 px.
- SupportAccess still uses audit.module.css (a.stack, a.main, a.end, a.sub, a.empty, sheet form) and ui/Button; those classes belong to another folder.

## Fixes made during checks
- Phone: the fixed bottom tab bar covered the last control on the IP-list page and the Add endpoint form. Added a phone-width bottom reserve (var(--space-8)) to ip.module.css and hookAccess.module.css.

## Checks (exit codes)
- pnpm -r typecheck: 0
- pnpm lines: 0
- vitest (tokens, type-scale): 0 (14 tests)
- vitest per folder (run by each worker): feature-switch 0 (9 files, 146 tests); security 0 (11 files, 104 tests, plus tokens/type-scale); hooks 0 (7 files, 117 tests)
- Playwright desktop, owned specs (security-feature-switches, security-ip-list, security-sign-in-code, security-uae-pass, security-support-access, setup-access, c4-webhooks): 11 passed, 1 failed (c4-webhooks secret test, see below)
- Playwright phone, owned specs + phone-no-sideways: 33 passed, 3 failed before the phone fix; after the fix, c4-webhooks and security-ip-list phone: 6 passed, 1 failed (same secret test)
- rm -rf apps/web/e2e-progress was refused by the permission system; the lines check was run without it.

## Known failure, not caused by this restyle
c4-webhooks.spec.ts:63 expects a secret matching /^whsec_demo_hook-n\d+$/. The generator (hookSign.ts newWebhookSecret) returns 32 random bytes, hex encoded, by design. hookSign.ts has zero diff against the base commit a8cfc09f. The test was not changed. Confirming it fails on the base commit needs a separate base build and was not run.

## Not done
- no-dead-clicks desktop: partial run only; stopped on the controller's decision (no rest of the suite). About 240 of roughly 300 tests ran before the 50-minute limit.
  Failing tests (all outside the owned folders), with base status:
  1. hr: nothing that looks pressable is dead [dedbasis+dimport+directory-sync+doc+docgaps+docread+einvoice]. Message: "#/docread | tile | Drafts (0) ... empty-state card" reported dead. Base: not checked.
  2. hr: every link on the role's pages opens a page [dedbasis+dimport+directory-sync+doc+docgaps+docread+einvoice]. Base: not checked.
  3. hr: nothing that looks pressable is dead [intel]. Base: not checked.
  4. hr: nothing that looks pressable is dead [leaveadv+loanask+mailmerge+me]. Base: not checked.
  5. hr: nothing that looks pressable is dead [parttime+payables+payelements]. Base: not checked.
  6. hr: nothing that looks pressable is dead [people 1/2]. Base: not checked.
  7. hr: nothing that looks pressable is dead [people 2/2]. Base: not checked.
  8. gm: nothing that looks pressable is dead [dedbasis+dimport+directory-sync+doc+docgaps+docread+einvoice]. Base: not checked.
  9. gm: every link on the role's pages opens a page [dedbasis+dimport+directory-sync+doc+docgaps+docread+einvoice]. Base: not checked.
  10. gm: nothing that looks pressable is dead [intel]. Base: not checked.
  11. gm: nothing that looks pressable is dead [leaveadv+loanask+mailmerge+me]. Base: not checked.
  12. gm: nothing that looks pressable is dead [payables+payelements+payhist]. Base: not checked.
  13. gm: nothing that looks pressable is dead [people 1/2]. Base: not checked.
  14. gm: nothing that looks pressable is dead [people 2/2]. Base: not checked.
  The messages for items 3 to 14 were not captured (the run was killed before its summary). No owned screen (feature-switches, setup/security, webhook pages) is in a failing group.
- phone-no-sideways on desktop, no-dead-bell / dashboards / home walks: not run.
- ui-conformance baseline and docs/verification/ui-conformance.latest.json rows: not changed (no measured run).
- Screenshots of hook signed check and receiver (access/HookSigned.tsx) not taken.

## Screenshots
Folder: docs/design/visual-v2/restyle/r3a/ (JPEG q70, viewport only, DPR 1)
- feature-switches-desk.jpg, feature-switches-phone.jpg
- setup-security-ip-desk.jpg, setup-security-ip-phone.jpg
- setup-security-sign-in-code-desk.jpg, setup-security-sign-in-code-phone.jpg
- setup-security-support-desk.jpg, setup-security-support-phone.jpg
- setup-security-uae-pass-desk.jpg, setup-security-uae-pass-phone.jpg
- setup-connections-hooks-new-desk.jpg, setup-connections-hooks-new-phone.jpg
- setup-connections-events-desk.jpg, setup-connections-events-phone.jpg
Each was checked for sideways scroll (0 at 390 px and 1440 px).

## Commits
- 8b9371ca feature-switch
- a248dfb2 setup/access hook pages
- 8dacedb3 setup/security
- phone fix and this report: see branch head
