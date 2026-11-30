# UX implement: insights (2026-11-30)

Branch `worktree-agent-ab66cfc073438ca37` (suggested name `ux/insights`).
Findings file: `docs/ux-review/findings/insights.md` (ids I-xx, called
INS-xx in the brief). INS-05 (rail / navigation) skipped by instruction.

## Done

| id | what changed |
|---|---|
| INS-01 | Executive panel "Gross pay, month on month" (title unchanged) now draws `TrendChart` (zero-based, 4 ticks, gridlines, values on the focus and previous month) for Feb to Oct gross from `trendBars()`. The per-month variance links moved into `TrendChart` (`hrefOf`). `ChangeBars.tsx` and strings `cbAxis`, `dbTrendNote` deleted; `dbChangeLabel` now describes gross. The change on September stays in the tile delta. No figure changed (gross 938,680.94 is the tile, not the chart). |
| INS-02 | `insights/Bars.tsx` no longer scales a 640 viewBox. It measures its card (`useContentWidth`) and draws one unit to the pixel: fixed height 240, 13 px labels (the type-scale token), bar width `min(48, slot*0.6)`, zero-based axis with hairline gridlines, value labels thinned below 40 px per slot except the focus bar. |
| INS-11 | One short-number rule in `ui/templates/ChartKit.tsx` (`compactNumber`): one decimal under 10k ("2.1k"), whole thousands to 999k, millions with one decimal, real minus. `compact()` (report charts, fils) and `compactCount()` (Insights counts) both use it. |
| INS-12 | Payroll trend table: once the run is signed off the October row reads the same word as the chart ("Signed off"); before sign-off it still reads "Waiting for sign-off" (golden text unchanged for the default story). Legend: the unpaid month's swatch is now the dashed outline that matches its bar, and the "Not paid yet" key sits in the same row as the other keys. |
| INS-04 | Pension contributions / DEWS "off" state is inside the page shell (`templates.page`, `PageHead`, shared `Empty` with one action "Open Pay settings" to `#/paypolicy`; new key `off.open`, en and ar). |
| INS-08 | The not-for-your-role page no longer says "Use Demo: switch person" (en and ar `shell.outsideHelp`). |
| one chart kit | `useContentWidth`, `compactNumber`, `niceStep`, `axisTicks` now live in `ui/templates/ChartKit.tsx`; `Chart.tsx`, `TrendChart.tsx` (re-exports, `useBoxWidth` alias) and `insights/Bars.tsx` all use them. |

## Skipped, with reason

- INS-05: navigation (told to skip).
- INS-08 remainder: hiding blocked routes from the GM's strips and the
  stale workspace-tab title need `shell/*` and `nav/*` (off limits).
  Only the wording was changed. `shell/Outside.tsx` untouched.
- INS-03 (print), 06, 07, 09, 10, 13 to 30: not in the priority list;
  not started. INS-10 is only partly served (shared width hook, short
  numbers, axis ticks; the eight bar implementations are not merged).

## Golden text: integrator action needed

`apps/web/e2e/golden/gm.golden.txt` (not edited by me) will differ on
`#/reports/dashboard-exec` (chart axis ticks and bar labels now gross
figures; "AED, change on the month before" and "Change against the
month before, Feb to Oct 2026" are gone, replaced by the Trend chart's
"Feb to Oct, from zero" note and ticks; the chart aria-label now reads
"Gross pay by month, February to October; ..."). It may also differ on
`#/insights/*` (bars now show an axis and one decimal under 10k, e.g.
"2.1k") and on `#/reports/pension-contributions` / `dews-statement`
(Empty adds the kicker "Nothing here" and the "Open Pay settings"
link, only where the setting is off). Headline figures are untouched:
regenerate and diff to confirm. The executive chart's "Variance, Feb"
link labels are kept.

## Conservative decisions

- Kept the panel title "Gross pay, month on month" (golden and demo
  script) and plotted gross, rather than retitling the change chart.
- Trend row word changes only in the signed-off phase.
- Value-label thinning on narrow Insights charts (focus bar always).

## Tests

- New: `tests/unit/chart-kit-compact.test.ts`,
  `tests/unit/insights-ux-render.test.tsx` (executive chart plots 9
  gross bars; trend row word signed and unsigned; pension off shell).
- Run: tsc --noEmit, `pnpm lines`, dashboards-d3, tenant-words-follow,
  arabic-parity, insights-social-ui, insights-hub, insights-site,
  the two new files. No Playwright.
