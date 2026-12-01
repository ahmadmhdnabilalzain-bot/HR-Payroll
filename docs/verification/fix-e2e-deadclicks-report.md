STATUS: DONE

# Fix dead clicks: three findings (branch claude/fix-e2e-deadclicks)

Base: claude/integration-s2 at 5dfa9695. Stage1 reference:
origin/claude/stage1-candidate (b27cea33), an ancestor of this branch.

## Finding 1: nodead-bell, sheet covers the bell

Result: NOT REPRODUCED on this build. `node scripts/e2e-shard.mjs
nodead-bell` passed 7/7 on desktop (phone skipped by the laptop guard),
before and after the change below. A full run of no-dead-bell.spec.ts on
desktop also passed 7/7.

Cause analysis:
- The inbox and sheet code (home/inbox/Notifications.tsx, ui/templates/
  Sheet.tsx, ui/presence.ts, shell/RoleMenu.tsx) is byte-identical to
  stage1 (`git diff origin/claude/stage1-candidate HEAD` is empty for
  these paths), so no merge changed the bell sheet's behaviour.
- The sheet already closes on a followed link (setOpen(false) in the
  link onClick), on Esc, on the close button and on the backdrop.
- Gap found: nothing closed the sheet when the page changed by another
  route (Back, a typed address, a hash link elsewhere), so it could stay
  open over the next page.

Change: home/inbox/Notifications.tsx (NotificationsSheet, useEffect):
while the sheet is open, a `hashchange` closes it. Covers both the bell
sheet and the phone-menu sheet in shell/RoleMenu.tsx.
Unit test: none added for this file (no existing render harness for the
sheet); covered by the nodead-bell shard above. Stated as a gap.

## Finding 2: directory-sync Setup links lead to "not on"

Cause (commits f1af2e82, c0d31c0a): directory-sync/SetupPage.tsx rendered the links to
#/directory-sync/run and #/directory-sync/log unconditionally (HEAD
lines 158 and 161), and the connectors, mapping and rules sections
always showed. The run and log pages are gated by the switch
(views.tsx guarded, mirror.ts SECTION_OF), so they answered "not on".

Change (apps/web/src/directory-sync/SetupPage.tsx):
- `const on = featureOn("directory-sync")` (feature-switch/mirror).
- While off: only the description and the switch render. Connectors,
  mapping, group map, rules, the Save button and both links are not
  rendered.
- While on: all sections and both links (run, log) render.

Other switched features (checked by read-only audit and by reading the
code): esign-provider/SetupPage.tsx: no links into its pages; send and
status gated (OK). notice-channels/SetupPage.tsx: log link sits inside a
branch that renders only when the company switch is on (OK).
setup/security/* (IpAllowList, SmsCodeSetup, UaePassSetup): links go to
#/feature-switches, not into the feature (OK). SupportAccess and
sso/SsoSetup: no links into the feature (OK). Projects, forecast,
demo-connectors, pension-extras, acct-split, bank-direct, dews,
bonus-pool, preboarding, candidate, benefits have no Setup page with
links (OK). directory-sync/notes.ts links are already gated by flagged().
Webhooks (setup/access) has no FeatureRow on its Setup page; see Finding 3.

Tests (new file apps/web/tests/unit/setup-feature-links.test.tsx):
- "shows no link to run or log while the switch is off": PASS
- "shows the links to run and log once the switch is on": PASS
- Also asserts no select or radio is rendered while off.
Walk: `-g "directory-sync"` on no-dead-clicks.spec.ts, desktop:
36 passed, 0 failed (includes the "it: every link" directory-sync shard).

## Finding 3: #/setup/connections/hooks "does not exist" for IT

Facts:
- On origin/claude/stage1-candidate the address exists. It renders the
  Webhooks list ("2 in the list", two endpoints), and the IT manager can
  open it: nothing refused IT on stage1; the registry's
  roleAllows() admits IT to Setup areas HR may reach (setup.hooks has
  roles hr and gm). Verified by a Haiku probe on a worktree served on
  port 4175: IT and HR both see h1 "Webhooks" and the list. The probe
  also found the three links on stage1: #/home (IT home tile,
  ItHome.tsx:120, "One connection is failing"), #/monitor/rules and
  #/setup/more/whatsapp (both via the Connections sidebar). The worktree
  was removed.
- On this branch the address still exists and the registry still lists
  it for IT (nav/areas/setup-access.ts, setup.hooks). The cause of the
  refusal is setup/access/hookGate.ts, added in commit 78b86afa ("C4
  WIP: switch gating, SSO guard, webhook rename"). Its HOOK_SEATS =
  ["hr","gm"] applied to the whole hooks address, so SetupAccess.tsx:31
  refused IT and rendered NotFound ("This page does not exist").
- Page status: the endpoint list and endpoint record existed before C4
  (IT had them). The event types page, the add page, the signed-delivery
  tab and the replay button are new (switch-gated).

Change:
- setup/access/hookGate.ts: HOOK_SEATS stays ["hr","gm"] for the NEW
  pages. New HOOK_LIST_SEATS = ["hr","gm","it"] for the existing list
  and record (and their deliveries tab). The signed tab stays HR/GM.
  Event types and add stay HR/GM plus the Webhooks switch.
- setup/access/Connections.tsx (HookRecord): the signed-delivery tab and
  the replay button show only when the switch is on AND the seat is in
  HOOK_SEATS, so IT sees the same record it saw before (resend included).
- The three links (#/home, #/monitor/rules, #/setup/more/whatsapp) need
  no hiding: IT may now open the target, the same as on stage1. The
  mayOpen check was not needed for them.

Tests (apps/web/tests/unit/webhook-gate.test.ts, updated):
- New expectations: endpoint list and endpoint record are allowed for
  hr, gm and it, refused for manager and employee.
- The deliveries-tab row now expects IT allowed, because it is the
  existing endpoint's tab. Replay itself is HR and GM only (view gate).
  This row was previously "replay (deliveries tab)" with IT refused.
  This is an expectation change, made because the brief requires IT's
  pre-existing access to be restored. Stated plainly here.
- New: HOOK_LIST_SEATS equals ["hr","gm","it"].
- Unchanged: HOOK_SEATS equals ["hr","gm"]; event types, add, signed tab
  refused to IT; switch-off refusals.
Result: webhook-gate.test.ts, setup-feature-links.test.tsx,
b8-switch-off.test.ts and directory-sync.test.ts: 60 passed, 0 failed.
Walk: `-g "it: every link"` on no-dead-clicks.spec.ts, desktop:
44 passed, 0 failed.

## Checks

- `pnpm -r typecheck > /tmp/tc.log 2>&1; echo exit=$?` : exit=0
- `rm -rf apps/web/e2e-progress; pnpm lines` : exit=0 ("line length ok")
- Unit tests of touched files: 60 passed (see above).
- `node scripts/e2e-shard.mjs nodead-bell`: passed 7/7 (exit 0), run twice.
- no-dead-clicks `-g "directory-sync"`: 36 passed.
- no-dead-clicks `-g "it: every link"`: 44 passed.
- Not run: the full nodead-clicks walk (excluded by the brief); golden
  files untouched; no headline figure path changed.

## Not done / notes

- No allow-list entries, no skipped tests, no golden edits.
- The sheet-close-on-hashchange change has no dedicated unit test.
- Commit attribution: the commit uses the Claude attribution line but
  not a model name, because the model-identifier rule applies to pushed
  artefacts.
