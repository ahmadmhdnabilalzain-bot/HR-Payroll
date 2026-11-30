
## Appendix: where the evidence is

| What | Where |
|---|---|
| Area notes with verdicts, computed values and per-area design-system notes | `docs/ux-review/findings/shell.md`, `hrpay.md`, `finance.md`, `crm.md`, `purchase.md`, `hiring.md`, `insights.md`, `motion.md`, `lead.md` |
| Navigation fix in full (rail per role, groups, file list, search ranking steps) | `findings/shell.md` section 4 |
| Motion specification, measurements and bundle report | `findings/motion.md` |
| Screenshots (398 JPEGs, 26 MB) | `docs/ux-review/shots/<area>/` |
| Sweep of all 543 routes, desktop and phone | `tools/metrics/all-hr-desktop.json`, `all-hr-phone.json`, summaries `summary-hr-*.txt` |
| Search test (16 queries), strip measurements, axe results | `tools/tmp-shell/palette.json`, `strips.json`, `axe.json` |
| Fail-open and timing scripts | `tools/tmp-motion/` |
| Harness, state builder, analysis and merge scripts | `tools/shoot.mjs`, `prep-state.mjs`, `analyse.mjs`, `merge.mjs` |

To re-run a sweep after fixes (from `apps/web`, with the preview on
port 4317): `node ../../docs/ux-review/tools/shoot.mjs --role hr --vp
desktop --noshot --routes "<list>" --metrics out.json`, then `node
../../docs/ux-review/tools/analyse.mjs out.json`. The summary's counts
(table-header styles, title positions, button shapes, off-token fonts)
are the numbers to drive down.

## What holds up (keep it)

- The HR Home, the explain panel's content, the sign-off stamp, the
  IBAN fix flow and the manager's "Book" flow.
- Type and colour discipline in the source: no literal colour outside
  the theme, no literal font size outside the scale.
- No sideways page overflow on any route at 390 px; 97% of phone tap
  targets at 44 px or more.
- Four themes that hold together; a nearly complete right-to-left
  mirror with no overflow.
- Reduced motion nearly clean; no `.animate(` outside
  `ui/safeAnimate.ts`; no page errors without WebGL or Web Animations.
- The report template (Journals, Trial balance, Chart of accounts):
  the one table a finance head would accept. It is the model for the
  shared table.
- The card-row settings pattern on `#/setup`, Leave and End of service.
- Story 1 runs clean end to end at all three viewports.
