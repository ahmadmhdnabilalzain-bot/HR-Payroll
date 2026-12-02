STATUS: DONE (2 of 2 folders)

# Restyle r6a: projects and esign-provider (Visual v2)

Base commit a8cfc09f. Branch claude/restyle-r6a. Owned folders:
apps/web/src/projects and apps/web/src/esign-provider.

## Commits (one per folder, pushed after each)

| Commit | Folder | Subject |
| --- | --- | --- |
| d9fa7957 | projects | Restyle projects pages to Visual v2 |
| 1d02274c | esign-provider | Restyle signature provider pages to Visual v2 |
| (next) | projects | Level the projects stat tiles in each row |

## Screens

| Page address | File | Kit template and components | Done |
| --- | --- | --- | --- |
| #/projects | projects/List.tsx | PageHead (ui/templates); StatTile x3 (one with `href`); Card (`pad` none, `container`) with SectionHeader; ProjectStatusPill and PlanPill as StatusChip; RowLink rows; NewProject card | Yes |
| #/projects/resources | projects/Resources.tsx | PageHead; StatTile x3; Card `container` around the scrolling week grid | Yes |
| #/projects/<id> | projects/StatusPage.tsx | PageHead; StatTile x3 (plan state as `sub`); Card + SectionHeader for phases, people, tasks, billing; StatusChip for phase, task and plan states | Yes |
| #/projects/<id> forms (new project, add phase, assign, add task) | projects/Forms.tsx | NewProject in a Card with SectionHeader; the inline forms keep the shared form layout (no kit form primitive exists) | Partly: forms use tokens only |
| #/esign-provider/setup | esign-provider/SetupPage.tsx | PageHead; Card `informational` with SectionHeader for the registry; Card `container` around FeatureRow | Yes (FeatureRow is shared, see below) |
| #/esign-provider/send | esign-provider/SendPage.tsx | PageHead; each waiting document a Card as `li`, `container` | Partly: native select and b.btn buttons (no kit Select or Button) |
| #/esign-provider/status | esign-provider/StatusPage.tsx | FilterList (shared template, not owned); meta block a Card `container` | Partly: the list itself is the shared template |
| #/esign-provider/status/<document> | esign-provider/StatusPanel.tsx | PageHead; Cards with SectionHeader (levels 2 and 3); `informational` for signed file, certificate and history; `container` for the state card | Yes |

Shared parts used as they are: `OffPage` (Parts.tsx) now sits in an
`informational` Card.

## Strings

None added, none changed. text-changes.md is untouched.

## Tests

- No unit test, e2e spec or golden file was changed, skipped or
  deleted. No allow-list or baseline entry was added.
- tests/unit/ui-conformance.baseline.json: untouched.
- docs/verification/ui-conformance.latest.json: see "Conformance" below.

## Exit codes and runs

- `pnpm -r typecheck` (after both folders' TypeScript edits): exit 0.
- `pnpm lines`: exit 0 ("line length ok (max 80)").
- `apps/web`: `vitest run` on the projects unit files (6 files): 82
  passed. On the esign and style files (12 files): 130 passed. After
  the last CSS change, the style, token and type-scale tests (3 files):
  17 passed.
- Playwright, against `vite build` plus `vite preview` on port 4190
  (`E2E_BASE_URL`, `E2E_REUSE=1`), `--trace off`, `--workers=1`:
  - projects.spec.ts and esign-provider.spec.ts, desktop: 7 passed
    (run before and after the last CSS change).
  - projects.spec.ts and esign-provider.spec.ts, phone: 7 passed
    (after the last CSS change).
  - Phone run of projects, esign-provider, phone-no-sideways and
    no-dead-clicks together: 31 passed, 1494 skipped, no failures. The
    skips are the specs' own skips on the phone project; I did not check
    each skip's reason.
  - no-dead-clicks.spec.ts `--grep "self-test"`, desktop: 3 passed.
  - Not run to the end: the desktop "surfaces the owner named" sweep of
    no-dead-clicks. It covers screens outside these folders, is not in
    this brief. It was stopped after 17 passes with no failures.
- Not run: the full web unit suite (the brief says not to), and the
  golden shard (not in the RESTYLE checklist; no golden file was touched).

## Screenshots

Folder docs/design/visual-v2/restyle/r6a/. JPEG at quality 70, viewport
captures (not full page: the full-page phone capture of the send page was
546 KB against the 150 KB limit). Each image is 1440 x 900 or 390 x 844.

- projects-list-1440.jpg, projects-list-390.jpg
- projects-status-1440.jpg, projects-status-390.jpg
- projects-resources-1440.jpg, projects-resources-390.jpg
- esign-setup-1440.jpg, esign-setup-390.jpg
- esign-send-1440.jpg, esign-send-390.jpg
- esign-status-1440.jpg, esign-status-390.jpg

Each was viewed. The one fault found (unequal stat-tile heights on the
project status page) is fixed in the last commit and re-shot.

## Conformance

- Re-measured with `scripts/ui-conformance.mjs --hash ...` on its own
  dev server (the preview port 4190 cannot be used: Node's fetch refuses
  it as a blocked port).
- #/projects/pj-credit and #/esign-provider/setup: measured checks are
  identical to their rows in docs/verification/ui-conformance.latest.json,
  so no row was changed.
- #/esign-provider/send and #/esign-provider/status: rows exist but the
  `--hash` filter did not select them, so they were not re-measured. Their
  rows were left unchanged.
- #/projects and #/projects/resources have no rows in the latest file and
  none were added.

## Needed outside my folders (not edited)

1. ui/templates FilterList: the esign status list still uses the old look.
   Owner of ui/templates to restyle it.
2. feature-switch/FeatureRow: the switch row on the setup page keeps its
   own border inside my container card (a box inside a box).
3. No kit Select, Field or Button component: the send route select, the
   project form inputs and the b.btn buttons keep their old look. A kit
   form primitive would let these move to the kit.
4. ui/templates PageHead, PageFoot and Empty are used unchanged.

## Judgement calls

- WORKER-RULES.md says not to restyle screens. The RESTYLE brief is this
  job, so I followed RESTYLE.
- Commits carry the Claude-Session trailer. The Co-Authored-By model line
  from the attribution reminder was left out, because the system rules
  bar model identifiers from commit messages.
- No sub-agents were used. Both folders share one checkout and one commit
  lane, and the brief limits sub-agents to Haiku medium, so I did the
  edits and checks myself in order.
