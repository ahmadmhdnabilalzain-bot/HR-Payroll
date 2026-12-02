STATUS: DONE

# Restyle sh2 report: sign-in, command bar, All pages index

Branch: `claude/restyle-sh2`. Base: head of `claude/join-final` at start
(`a8cfc09f`); `claude/join-final` moved to `e11d7b85` during the work and
was merged (`--no-ff`, no conflicts; none of its 18 files are in these
folders). Brief: `docs/briefs/RESTYLE.md` and `RESTYLE2.md`, with the
sh2 owner exception (shell sign-in, command bar, All pages index).

## Screens

| Screen (address) | File(s) | Kit used | Done |
| --- | --- | --- | --- |
| Sign-in (`#/`, signed out) | `shell/SignIn.tsx`, `SignIn.module.css` | `Card` (as `li`, `rise`), `SectionHeader` (h2) | yes |
| Command bar (Ctrl/Cmd+K, `/`) | `shell/CommandPalette.tsx`, `CommandPalette.module.css`, `actions/actions.module.css` | shared `ui/button.module.css` (primary, secondary); kit tokens | yes (not a kit component; no kit template exists for it) |
| All pages index (`#/s/all`) and phone section pages (`#/s/<section>`, More) | `shell/SectionPage.tsx`, `SectionPage.module.css`, `SectionList.tsx`, `SectionList.module.css` | `Card` (container, per group), `SectionHeader` (h2 word, h3 group) | yes |
| Desktop section sheet | `shell/SectionPanel.module.css` | tokens only | CSS only. The component has no importer in `src` (dead code), so nothing renders it |

## Behaviour and text

- Look only. Every check, state, message, order of steps, seat list and
  the sign-in handlers are unchanged in `SignIn.tsx`. Command results,
  order, groups, shortcuts and Enter are unchanged.
- Strings added: none. Strings changed: none. `text-changes.md` untouched.
- Accessible names are unchanged; the section headings keep their level
  (h2 on sign-in and the index words, h3 for the index groups).
- Tests changed: none. No test weakened, skipped or deleted.
- `ui-conformance.baseline.json` and `ui-conformance.latest.json` not
  changed: I did not run a conformance command for these screens.

## Checks (foreground, real exit codes)

| Check | Result |
| --- | --- |
| `pnpm -r typecheck` (before and after the merge) | exit 0 |
| `pnpm lines` | exit 0 ("line length ok (max 80)") |
| `pnpm vitest run` on the 20 unit files that cover these screens and the tokens, type scale, RTL and sign-in gate | exit 0: 20 files, 231 tests |
| e2e, desktop: sign-in specs (`sign-in-access`, `security-sign-in-code`, `security-uae-pass`, `c4-sso`, `opening`, `security-support-access`, `seats`) and command-bar and index specs (`action-first`, `ux-shell-modes`, `smoke`, `messages`, `meetings`, `ux-people-lifecycle`, `security-feature-switches`) | 70 passed, 2 skipped (after the merge) |
| e2e, phone: the same set plus `e2e/phone-no-sideways.spec.ts` | 83 passed, 13 skipped (after the merge) |
| e2e, desktop: `no-dead-clicks.spec.ts` | FAILS on some HR shards; the same shards fail on the base build (see below) |

### no-dead-clicks: failing before my change too

I stopped the desktop no-dead-clicks run after the shards below, and
ran the same tests on a worktree of `claude/join-final` at `a8cfc09f`
(base, no sh2 changes). Each failure is the same on both:

- `dedbasis+dimport+directory-sync+doc+docgaps+docread+einvoice`: fails
  "nothing that looks pressable is dead" and "every link ... opens a
  page" for hr (and other roles on base).
- `intel`: hr and gm fail on base.
- `leaveadv+loanask+mailmerge+me`: hr and gm fail on base.
- `parttime+payables+payelements`: hr fails on base.
- `people 1/2`, `people 2/2`: hr and gm fail on base.

The join-final base for that comparison was `a8cfc09f`, whose commit
message already said "not done: no-dead-clicks". Its later head
(`e11d7b85`) is merged here and is working on those dead-click fixes.
I did not run the rest of the no-dead-clicks suite, so I cannot say
which of its other shards fail. None of the failing pages use the
files in this change.

## Screenshots

`docs/design/visual-v2/restyle/sh2/` (JPEG, quality 70, DPR 1, English
and Arabic, signed in as HR except the sign-in page, which is signed out):

- `sign-in-1440x900-en.jpg`, `sign-in-1440x900-ar.jpg`
- `sign-in-390x844-en.jpg`, `sign-in-390x844-ar.jpg`
- `command-bar-1440x900-en.jpg`, `command-bar-1440x900-ar.jpg` (query "pay")
- `command-bar-390x844-en.jpg`, `command-bar-390x844-ar.jpg`
- `all-pages-1440x900-en.jpg`, `all-pages-1440x900-ar.jpg`
- `all-pages-390x844-en.jpg`, `all-pages-390x844-ar.jpg`

I looked at each one. The index first ran as one wide column on desktop;
it now runs in three columns (320 px minimum). Everything else looked
right in both languages.

## Needed outside these folders

- Nothing blocking. The kit has no sign-in or index page-header template;
  the sign-in title and the index title stay as h1 with kit type tokens.
- The `SectionPanel` component is not imported anywhere; it may be
  leftover from an earlier design and could be deleted in a separate change.
