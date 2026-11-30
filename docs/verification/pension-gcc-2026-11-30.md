# GCC nationals' pension (UAE-015): built (30 Nov 2026)

Branch claude/build-pension-gcc. Sources: docs/research/2026-11-30-gcc-reverify.md
(official GPSSA GCC page, English and Arabic, fetched 30 Nov 2026, "Last
Updated 08/04/2025") and the earlier note
docs/research/2026-11-30-pension-dews-sources.md. Everything is "as we read
it". No authority has checked or accepted any figure.

## Built
- Engine: rules/gcc-pack.ts (GCC_PACKS, each value with status and source),
  sources-gcc.ts, gcc-pension.ts (`computeGccContribution`, exact fils,
  trace lines). Employer share = min(home share, 15%); the employee bears
  the difference (Cabinet Resolution 64/2024 Art 2).
- Home-country field: additive and optional, in the pension slice
  (`pension.homeCountry`, op `homeCountry`, audited as
  `people.pension-home-country-recorded`); falls back to the nationality
  already on the record. No people-record file was rewritten.
- demo-data gcc-lines.ts (`gccOutcome`, `gccFor`): behind the existing
  `Compute pension` setting (OFF by default). It never touches the run's
  payslip, so gross, net and file figures cannot move.
- Screens: GCC card on #/intel/pension (home-country select, status,
  shares with explain drawers, "what stays Not computed and why", sources),
  a worked example (the sample company has no GCC national), payslip lines,
  a separate GCC section in the pension-contributions report (screen, CSV,
  PDF) and in the payslip PDF. English and Arabic (Arabic NEEDS NATIVE
  REVIEW).

## Computed vs Not computed
- Computed: Oman (11% / 7.5% on total wage, from 1 Jan 2024); Bahrain
  private (15% / 7% from Jan 2026; 16% Jan 2027; 17% Jan 2028, the employee
  bearing the part over 15%) only when the fixed allowance is known.
- Not computed, with reason shown: Saudi Arabia (base is basic + housing +
  commission; the record does not split it); Kuwait (KD 2,750 cap and KD 230
  floor) and Qatar (QR 6,000 cap): no official AED conversion held; home
  country not recorded; Abu Dhabi sites (Abu Dhabi Pension Fund, rates
  unconfirmed).

## Values that stayed UNCONFIRMED (never used as numbers)
- Late penalty 0.1% a day: not on any fetched official GPSSA page.
- Qatar start date: printed "3/1/2023", ambiguous; the older 10% / 5% row
  has no end date and is not held.
- AED conversion for the KD and QR ceilings.
- The 15% cap (Cabinet Resolution 64/2024, read 29 Nov) and the 15th-day
  due date were not re-opened today; the due date is held as secondary.
- Home-country sites and circulars were not fetched; only GPSSA.

## Tests
- engine tests/gcc-pension.test.ts (14), demo-data tests/gcc-lines.test.ts
  (6), web tests/unit/pension-gcc.test.ts (5), pension-gcc-report.test.ts,
  e2e/pension-gcc.spec.ts (desktop and phone; shard with pension-dews).
- `pnpm lines`, `pnpm -r typecheck` pass; `vitest run tests/unit` passes
  except the 3 known ui-conformance ratchet tests.

## Remaining
- Native Arabic review. Saudi needs a housing/commission split on the
  record. Kuwait and Qatar need a sourced conversion.
