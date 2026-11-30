# Held until built (private; not for distribution)

Features that are on the ledger or the build list and have no screen yet. On the comparison sheet they carry only the marker "Available at handover". They are never described as built, shown or in the demonstration, never sit in the lead ten, and are counted apart in the coverage strip. Move each into the normal rows the day it has a screen (remove `handover=True` and add the screen path in `compare_rows.py`; the build stops if a row has no screen and no marker).

| Sheet row | Feature | Where it is on the ledger or build list | Gap-table id |
|---|---|---|---|
| 14 | Prior-payroll import with opening balances | `PLANNED_NEXT` in docs/marketing/src/build.py ("Nearer term" in the features guide): "Import that loads data, with rollback and opening balances from a previous payroll" | CH-04 (BUILD NOW) |
| 15 | Basis recorded on each deduction | `PLANNED_NEXT`: "Recording the basis for each deduction when it is applied" | PR-26 (BUILD NOW) |
| 19 | Suspension as a recorded state | `PLANNED_NEXT`: "Suspension as a lifecycle state" (the warnings screen also prints that suspension is not built) | CH-08 (BUILD NOW) |
| 28 | Hospitality and logistics sector setups | LEDGER 24w: "deferred to later next week. Not built now." | AD-05 (related) |

Not ours to claim (they have it, we do not): annual-leave salary advance (LV-08), air-ticket claims (LA-05), DEWS (GS-09), direct bank payment (BP-01), scheduled reports (AN-03). These sit in the "They have, we do not" section as "Not in the product today".

Note: LEDGER 24w and the product's sector profiles (packages/tenant/src/config.ts) say "construction"; docs/marketing/src/features.txt row 24.05 says "contractor". The comparison sheet uses "construction".
