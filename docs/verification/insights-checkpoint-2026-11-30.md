# Insights checkpoint (30 Nov 2026)

Branch: claude/build-platform-insights (not pushed).

## DONE
- apps/web/src/insights: model, state, csv (parsers, layouts, samples),
  calc (pure), demoData, explain, docs (PdfDoc, en/ar), words (en/ar),
  audit, areas (3, HR and GM, noIt), module, module.ui, data, useInsights,
  parts, Bars (own count chart with table toggle), WebsitePage,
  SocialPage, ImportPage, InsightsView, css.
- Shared edit: nav/groups.ts (new reports group "insights").
- Tests: tests/unit/insights-calc.test.ts, insights-words.test.ts;
  kernel-registry.test.ts updated (areas, section, reducer, state keys,
  slices 17). These pass. tsc and `pnpm lines` were clean.

## REMAINING
1. Read the full `vitest run tests/unit` result (was running in the
   background, output in the scratchpad tasks folder) and fix any failure
   caused by the new module (nav, audit, brand, inline-strings, boundary).
2. e2e spec apps/web/e2e/insights.spec.ts (desktop + phone): demo source,
   CSV dry run with a problem, personal account refusal, import, explain
   drawer, PDF download, IT sees nothing, Hide amounts on spend, log.
3. Add `insights` to the "intel" shard in apps/web/scripts/e2e-shards.mjs;
   run `pnpm e2e:shard verify`.
4. Run the e2e spec alone (port 4304, --workers=1 --trace off) on both
   projects, under flock /tmp/heavy.lock.
5. Check golden-text and headline figures unchanged (new pages only).
6. Write docs/verification/insights-2026-11-30.md with the LEDGER note.

## Next step
Check the unit result, then write insights.spec.ts.

## Commands
cd apps/web && npx vitest run tests/unit/insights-calc.test.ts
tests/unit/insights-words.test.ts tests/unit/kernel-registry.test.ts
flock /tmp/heavy.lock npx tsc --noEmit -p .   (apps/web)
pnpm lines   (repo root)

## Known failing
None known; full unit run result not yet read.

## Decisions
- Areas sit in Reports, new group "Insights"; route section "insights".
- Imports are all-or-nothing; latest import per kind replaces the
  earlier; demo rows are generated on read, not stored.
- Own SVG count chart (the shared BarChart hides itself under Hide
  amounts, wrong for counts); reuses ChartKit CopySlide and chart css.
- Spend is the only money figure (Money component, PDF money column).
