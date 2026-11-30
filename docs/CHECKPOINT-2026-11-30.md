# Checkpoint, 30 Nov 2026 (resume in about 2 hours)

Written by the controller session so any session can resume. The working
branch is `claude/affectionate-carson-0qoxdu` (merged and pushed up to
the commit named in the last line of this file). Read HANDOVER.md
(START HERE) and LEDGER.md sections 22 to 24di first.

## Build sessions (each pushes only to its own branch)
| Branch | Builds | Session title |
|---|---|---|
| claude/build-pro-transaction | PRO request to invoice (24df) | PRO transaction A to Z |
| claude/build-meetings | meeting scheduler, meeting assistant | Meeting scheduler |
| claude/build-finance-a | invoicing, inventory, fixed assets, budgets | Finance breadth |
| claude/build-finance-b | VAT and CT prep, e-invoicing readiness, bank feeds, bank channel | Tax and bank |
| claude/build-entities | multi-entity, multi-currency, chat across entities | Entities |
| claude/build-people-extras | learning, engagement, 360 and nine-box, scheduled reports, assistants | People extras |
| claude/build-payroll-depth | gratuity accrual, settlements, formula earnings, cut-off, attendance to pay | Payroll depth |
| claude/build-time-extras | comp-off, Bradford, rotation, WFH agent, devices, project billing | Time extras |
| claude/build-hiring-workflow | ATS depth, workflow builder, benchmarks, templates | Hiring and workflow |
| claude/build-platform | connectors, monitoring, privacy policy, insights, messaging channel | Platform |
| claude/build-pension-dews | pension and DEWS from primary sources | Pension and DEWS |
| claude/build-arabic-sweep | hard-coded English to catalogues, Arabic, RTL | Arabic sweep |
| claude/build-ui-longtail | concept D long-tail screen migration | UI long tail |
| claude/build-ui-home | concept D Home, People workspace, motion, contrast | UI Home |
| claude/build-mobile-app | Expo app scaffold (COMPLETE, not merged) | Mobile app |
| claude/wip-film-final | launch film (ON HOLD until 'film go') | Film (Fable) |
Each build session wrote docs/verification/<task>-checkpoint-2026-11-30.md
with DONE, REMAINING and the exact next step. To resume a reclaimed
session, start a new session from that branch and give it that file.

## Resume rule (owner, 30 Nov): TWO SESSIONS AT A TIME
The owner's usage limit burns fast. Resume a PAIR, wait until both have
finished or checkpointed, merge and gate their branches, then start the
next pair. Pairs, in order: (1) build-ui-home + build-ui-longtail;
(2) build-arabic-sweep + build-payroll-depth; (3) build-time-extras +
build-pro-transaction; (4) build-finance-a + build-finance-b;
(5) build-entities + build-meetings; (6) build-people-extras +
build-hiring-workflow; (7) build-platform + build-pension-dews. The mobile
app (complete) merges after pair 2. The film resumes only on 'film go'.

## Merge order (controller)
1. UI first: build-ui-home, build-ui-longtail (largest file footprint).
2. build-arabic-sweep (strings), then build-mobile-app (new workspace).
3. Feature branches, smallest conflicts first: payroll-depth, time-extras,
   pro-transaction, finance-a, finance-b, entities, meetings,
   people-extras, hiring-workflow, platform, pension-dews.
After each merge: `pnpm lines`, `pnpm -r typecheck`, unit tests, the
affected e2e shards; regenerate goldens only with figure proof.

## Gate before any deploy (owner rule: only a gated commit deploys)
typecheck, `pnpm lines`, all unit tests, full e2e quick group, the
hidden-amount leak scan per role, the headline numbers (net 933,730.94;
gross 938,680.94; file 908,430.94 with 25,300.00 held; Oct vs Sep
-19,669.06 with U+2212; leaver settlement 191,702.27; HR waiting 4; hiring
totals 1,395,284.67 / 340,659.67 / 759,600.00 / 295,025.00), a
served-like-Render smoke, vendor-name and overclaim grep. Render: only
`hr-payroll-*` resources, never `manar-erp`; live service
srv-dc3urhajnfac73avp20g, manual deploy.

## State of the baseline
- e2e: all shards fixed to green on 576073a except `devices` (the phone
  device matrix, deferred by the owner). A fresh full `quick` run was
  started on that code and was in progress at checkpoint time.
- Unit tests: 2,947 passed, 1 skipped. Golden text files regenerated with
  figure proof (docs/verification/golden-regeneration-2026-11-30.md).
- Live site: still wave 1d (commit 7744898). Nothing newer is deployed.

## Sales material (done, in docs/marketing)
Client set describing the final product: What-You-Can-Do, Why, Features,
Comparison, 30-Reasons, Technical-Brief; INTERNAL Salesman-Demo-Guide
(one answer: "This is a demo, not all workflows will run."). Contact
details are placeholders until the owner supplies them.

## Film
On hold. Strategy v2 in docs/marketing/video/. Setup script
media/setup-render-machine.sh. Rendering uses the Fable model. Plugin
marketplaces remotion-dev/skills, greensock/gsap-skills and
heygen-com/hyperframes were refused by the session classifier: use the
read-only reference clones; the film resumes on the message 'film go'.

## Open owner questions
Contact details for the PDFs; native-app timing and design pass; real
generative AI or rule-based assistants; MOHRE/PRO filing and salary
cards stay out of scope; whether the Arabic is released after native review.


## TOTAL HOLD (owner, 30 Nov about 17:50 Dubai)
Everything is paused: all build sessions, the three release gate sessions
(A leak scans, B no-dead and no-blank walks, C fail-open walks; their
status notes are on branches claude/gate-fixes-a, -b, -c under
docs/verification/gate-*-status-2026-11-30.md), the film, and the local e2e
run (status in docs/verification/e2e-baseline-status-2026-11-30.md).
Release candidate = claude/affectionate-carson-0qoxdu (app code frozen at
the 576073a state; Blueprint CSP hash added in f86d543). Do not merge any
build branch into it before the deploy.
Resume at 19:21 Dubai (15:21 UTC): gates and my e2e first (deploy by 11 pm to 12 am),
plus build pair 1; then pairs, two at a time. Gate B findings to fix
first: employee bell dead list items; Decisions heading focus after
#/home/decisions; session-reminder spec timing after the 10 minute idle
change.


## NEW PLAN (owner, 30 Nov, later): one deploy after everything merges
From 19:21 Dubai: build sessions run TWO AT A TIME in sequence (pairs 1 to
7 above). After each pair: merge into claude/affectionate-carson-0qoxdu,
fix shared-file conflicts, run lines, typecheck, unit tests and the
shards the pair touched, then start the next pair. When all are merged:
full release gate (gate sessions A, B, C and the full quick group), then
ONE deploy to Render so the live link has everything combined. The old
deadline (deploy by 11 pm to 12 am) is dropped. Whatever is still pending
afterwards is built later (the owner or his other account). The film stays
on hold until the owner says 'film go'. Merging build branches into the
working branch is now allowed (the earlier freeze applied only to tonight's
planned early deploy).
