# Golden text regeneration, 30 November 2026

The goldens `apps/web/e2e/golden/hr.golden.txt` and `gm.golden.txt` were
stale: the shell, Home, rail, index sheet, sign-in and many pages have
changed on purpose since they were recorded. They were regenerated with

    GOLDEN_WRITE=1 E2E_BASE_URL=http://localhost:4202 \
      pnpm exec playwright test e2e/golden-text.spec.ts \
      --project=desktop --workers=1 --trace off

against a preview of this branch. The product was not touched and the
spec is unchanged (its 10 minute limit is enough: a full HR walk took
2.9 minutes on a quiet machine; one earlier run timed out under load).

## Method

Every decimal figure (AED amounts, counts with decimals), date and the
"Waiting for a decision" count was pulled from the old and new golden
and compared, per role, as a set and as occurrence counts.

| Check | HR | GM |
| --- | --- | --- |
| Distinct figures and dates, old | 1082 | 1079 |
| Distinct figures and dates, new | 1080 | 1077 |
| Figures newly appeared | 0 | 0 |
| Figures that disappeared | 2 (dates) | 2 (dates) |
| Figures with a changed value | 0 | 0 |

## Headline figures (occurrences in the file, old to new)

| Figure | HR | GM |
| --- | --- | --- |
| Net 933,730.94 | 27 to 27 | 28 to 30 |
| Gross 938,680.94 | 35 to 31 | 41 to 37 |
| File 908,430.94 | 21 to 21 | 19 to 21 |
| Held 25,300.00 | 29 to 30 | 32 to 33 |
| Oct vs Sep, minus AED 19,669.06 | present, present | present, present |
| Leaver settlement 191,702.27 | 8 to 8 | 8 to 8 |
| Waiting for a decision | 4 to 4 | 2 to 2 |

The Oct vs Sep figure is printed with U+2212 in both the old and the
new golden.

## Figures that changed, and why

| Change | Class |
| --- | --- |
| "16 December 2017" and "6 February 2017" (ERP list) now read "Joined 16 Dec 2017" and "Joined 6 Feb 2017" | Explained: date format |
| Home no longer prints "+AED 4,950.00" as its own line; 4,950.00 is still on Home | Explained: Home layout |
| GM Home no longer prints "Left in the hiring budget: AED 295,025.00"; the figure is still on the hiring budget page | Explained: Home copy |
| ERP ledger no longer prints "AED 938,680.94 debit and AED 938,680.94 credit, equal."; the totals row and "Debits and credits are equal." remain | Explained: copy |
| Pay-run approve now prints 25,300.00 and its minus form (held-back panel) | Explained: new panel, headline unchanged |
| Other occurrence counts moved by 2 or 4 (rail, index sheet, Home) | Explained: shell repeats figures differently |

Suspicious changes: none. No figure changed value; none is new.

## Live-numbers specs

The specs that quote the headline figures (clock, dashboards-d3,
intel-governance, pdf, sandbox-ledger, scenario-flows,
scenario-journeys, scenario-month, shifts) quote only figures that are
present in the new goldens (each found 16 to 64 times).
