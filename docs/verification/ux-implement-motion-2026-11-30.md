# UX implement: motion and first paint (2026-11-30)

Branch: `worktree-agent-aa8a3525a2efe1a0b` (suggested name `ux/motion`).
Area: motion (findings/motion.md, MOT-*) plus SYS-01 and the fail-open
rule. Nothing under `shell/`, `nav/` or `ux/` was edited, and
`components/explain/assembly.ts` was not touched.

## Done, by finding id

- SYS-01: `html { zoom: 1.2 }` at 1680 px and wider deleted from
  `theme/tokens.css`. The rail (`shell/Rail.module.css`) is already
  `position: sticky` under the bar with its own scroll
  (`inset-block-start: var(--bar-h)`, `max-block-size`), so it needs no
  change once the zoom is gone. The JS that reads the page zoom
  (flight, listEnter, heightTween, ReportPage, Explain) falls back to 1.
  Big screens now rely on the presenter's browser zoom, as the script
  asks; no raised type tokens were added (type tokens stay 12 to 56).
- MOT-01: a designed static skeleton in `apps/web/index.html` (top bar,
  rail, heading and three cards in the app's paper and ink, light, dark,
  sunlit and OLED, phone layout). It is a sibling of `#root`, has no
  text and no brand name (the brand test still passes; the title stays
  the neutral static one that the app replaces at mount), has no
  `Date.now`, and goes by CSS the moment `#root` has content. It also
  hides when the existing failure message shows. Not done: splitting
  the 9 MB route chunk (see skipped).
- MOT-02: `crossFadeIn`, `tokenMs`, `pageParts` and the `--dur-route-*`
  tokens deleted. Route changes stay a cut, as the build always did.
- MOT-04: explain drawer assembly capped. Slide 240 ms in, 160 ms out
  (`--motion-panel`, `--motion-exit`, `--ease-out`, `--ease-in`); steps
  take 200 ms and their delay is 30 percent of assembly.ts's own
  stagger, never above 200 ms (CSS only: `--step-at`), the "after"
  block the same, so the whole working lands within about 400 ms after
  the slide. Figure flight (420 ms) unchanged. `CLOSE_MS` 200 to 160.
- MOT-05: one rule, tested. `html:not([data-motion="on"]) *` has
  `animation-name: none !important` (`theme/base.css`); `index.html`
  runs a 1 ms probe on `<html>` and sets `data-motion="on"` only from
  its `animationstart`. With animations frozen at frame 0, disabled or
  absent, nothing animates and every element rests in its final state,
  including the keyframes owned by `shell/` and `nav/` (SectionPanel,
  GroupTabs, CommandPalette, IndexSheet) that start at opacity 0. Also
  the two page-root entrances no longer start at opacity 0
  (`people/page.module.css` `enter`, `payrun/PayRun.module.css`
  `swap-in` and `swap-in-back`: transform only).
- MOT-07: page skeleton appears only after 400 ms of waiting, with no
  fade (`ui/templates/motion.module.css`). The "hold at least 300 ms"
  half is not done.
- MOT-09: Home bar fill is the one hero move (400 ms, no 260 ms or
  620 ms delay); board tiles stagger 20 ms, capped at 6.
- MOT-10: one token set in `theme/motion.css` (press 80, hover 120,
  move 200, panel 240, hero 400, exit 160, loop 1400; `--ease-out`
  `cubic-bezier(0.2, 0, 0, 1)`, `--ease-in` `cubic-bezier(0.4, 0, 1, 1)`,
  `--ease-linear`), all `0.01ms` under reduced motion. All CSS outside
  `shell/`, `nav/`, `ux/` and `theme/` moved to the new names (about 50
  files) and the old `--d-*`, `--dur-route-*`, `--dur-roll`,
  `--dur-spring`, `--spring`, `--ease-spring` are deleted.
- MOT-11 (partial): keyword `ease` after a motion token replaced by
  `var(--ease-out)`, the Toast spring replaced by 200 ms ease-out, the
  drawer curves replaced. Other literal durations in module CSS remain.
- MOT-12: `ui/motionTokens.ts` (`ms`, `ease`, `parseMs`; unit-aware, so
  `.16s` works). `glide.ts`, `listEnter.ts` and `chartMotion.ts` now
  delegate to it; chart tokens were silently ignored before. Stagger
  constants moved to 20 ms and 6 (`STAGGER_MS`, `STAGGER_CAP`, chart
  `STAGGER`). The tab glide is 200 ms on `--ease-out`.
- MOT-14: `useReveal` and the `[data-reveal="wait"]` CSS deleted; report
  sections below the fold are simply there.
- MOT-18: the explain drawer's 120 ms reduced-motion fade is removed
  (`FADE_MS` gone; open and close are instant) and `IssueRow` now uses
  `behavior: "auto"` under reduced motion. `shell/commands.ts` (two
  `smooth` scrolls) is in `shell/`: recorded, not edited.
- MOT-19: unused `gsap` import deleted from `demo/motion.ts`.

## Skipped, with reason

- MOT-08 (close role menu before switching role): the menu is in
  `shell/TopBar.tsx`; not edited. For the shell session: close the
  menu before the dispatch, and key the Home entrances on route not
  role (`PayRunHero`, `StatusLead` `swap-in`).
- MOT-03 (command palette first frame): all in `shell/CommandPalette*`.
  Its CSS still reads the deprecated `--dur-route-in` through a
  fallback (160 ms) and the `--dur-*` aliases.
- MOT-06 (frame shift into the pay run): `App.tsx` and shell rows.
- MOT-13 (explain drawer composes `ui/Drawer`): values now match
  (240 in, 160 out, same curves); structural merge not done.
- MOT-15, MOT-16, MOT-17, MOT-20, MOT-21, MOT-22: not started (module
  hover audit, press dialect, layout-animating transitions, film start
  rule, rail affordance, list FLIP). MOT-21 is in `shell/`.
- MOT-01 (2) and (3), splitting the 9.4 MB route chunk and `lazy()` per
  section: build-structure change (views.tsx, vite config) that the
  integrator should own. `people/useRoll` and the org chart still import
  gsap, so gsap stays in the entry graph until they move to safeAnimate.
- MOT-11: remaining literal durations (about 40 sites) and the `linear()`
  spring sampled in `ui/flight.ts` (the figure flight is the one kept
  hero move).

## For the shell session (do not edit from here)

- `shell/`, `nav/`, `ux/` still read the old `--dur-fast/base/slow/hero`,
  `--ease-in-out` names. They resolve: motion.css keeps them as
  deprecated aliases of the new scale (`--dur-slow` is now 240, not 320).
  Move them to `--motion-*` and delete the alias block in
  `theme/motion.css`; `tests/unit/motion-failopen.test.ts` already
  forbids the old names everywhere else.
- `shell/CommandPalette.module.css:266` uses `--dur-route-in` (now
  unset, so its 160 ms fallback applies).

## Decisions taken conservatively

- Fail-open is a global gate rather than editing 40 keyframes: it also
  covers the shell-owned ones. The cost is that on the very first frame
  (before the probe's event) no animation runs; entrances that begin
  after that behave as before.
- Type tokens, copy, Arabic strings and money rendering were not
  touched, so no golden text and no headline figure can change.

## Tests

- New `tests/unit/motion-failopen.test.ts` (11 tests): the data-motion
  guard in `base.css`, the probe in `index.html` and its single setter,
  page-root keyframes not starting hidden, no scroll-reveal, one token
  set with the specified values, no old token names outside the shell,
  no `crossFadeIn`, no gsap import, `parseMs` for `.16s`, `0.01ms`.
- `pnpm exec tsc --noEmit` (apps/web): clean. `pnpm lines`: ok.
- `pnpm exec vitest run tests/unit/motion-failopen.test.ts
  tests/unit/fail-open.test.ts tests/unit/brand.test.ts`: pass.
- A 17-file subset (explain, style-rules, tokens, type-scale,
  no-animate, boundaries, home-board, kernel-registry, ledger-render,
  ux-shell-modes and the three above): 159 tests pass. The whole
  `tests/unit` run did not finish inside 15 minutes on the shared
  machine (timed out, no failures printed), so it is left to the
  integrator.
- Playwright and `ui:conformance` not run (integrator). The existing
  `e2e/failopen.spec.ts` mentions `[data-reveal='wait']`; it still
  passes by construction (the attribute is never set now).
