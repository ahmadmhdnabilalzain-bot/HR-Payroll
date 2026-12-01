# Screen captures: what is here and what may not be shown

Shared by the film session on 1 Dec 2026 for the reel sessions. Read-only for them. `cap/*.png` are 2880 x 1800
(1440 x 900 CSS at 2x); `cap1x/*.jpg` are 1440 px copies used automatically by `cropStyle` for wide regions.
Regions in code are `[x, y, width, height]` in 1440-wide CSS pixels.

How they were made: the app built from the wave-8 integration checkout, served with `npx vite preview --port
4191` in `apps/web`; Playwright at 1440 x 900, device scale 2; before load, `localStorage.opening = "seen"` and
`localStorage.signedIn = "<role>"` (`hr`, `gm`, `finance`, `it`); route in the URL hash (for example
`#/people/papers/expiring`, `#/reports/dashboard-exec`); scroll with the mouse wheel for lower parts.

## Rules for every capture

1. **Crop below the top bar: y >= 96.** The top bar carries the language toggle in Arabic script, and the film
   has no Arabic anywhere. Never show a full screen. Files named `ar-*`, `*-ar`, and `*-hide` are not in this
   folder for the same reason.
2. **No readable "paid", "pays on", "Paid" step, or "On time".** Crop around them. Known places are listed below;
   the list is not complete: read every region at full size before using it.
3. **A crop edge falls between elements, never through a word, a button or a row.**
4. **No empty states, no "page does not exist", and one period only** (October 2026 against September).
5. The voice names only what the region shows. If the line is about catching something early, show items
   still to come, not items already late.

## Checked this week (bank film)

| File | What it is | Use | Avoid |
|---|---|---|---|
| x-people | People list with a person's summary | `[216,185,1224,620]` | tab row above y 185 is cut at the right edge |
| person-aisha | One employee's record | header `[240,185,1180,330]` | lower part is pay detail |
| x-variance, rep-variance | Variance against last month, gross bridge | `[250,300,1155,560]` | – |
| L10-journal-pr | Pay-run journal, posted | lines `[216,395,1224,455]` | the big 938,680.94 beside a net figure confuses; last row has no department |
| L8-signed | Pay run signed off | right column `[905,140,400,405]` | left table says "paid to that day"; "Continue to Pay" |
| payrun-approve | Sign-off screen, waiting | y >= 365 only | stepper above has a "Paid" step |
| expiring | Documents expiring, top of list | header `[250,190,800,300]` | rows below are all "Expired" |
| n-expiring-soon | Same list scrolled to "Within 30 days" | `[262,240,800,300]` | – |
| w8-recruit-board | Hiring pipeline board | three columns `[262,340,853,447]` | fourth column is cut by most crops |
| x-hiring-budget | Hiring budget | `[250,272,1160,608]` | footer line at the very bottom |
| x-exec | Executive dashboard | "Before sign-off" rows, y >= 620 | tile "People paid 31" |

## Barred as they are

| File | Why |
|---|---|
| home, w8-home, x-home | "pays on 30 Oct", "prepared, not paid yet" in the hero block |
| payrun-review, payrun-pay, x-payrun | "People who cannot be paid in the file", "People paid", "Mark the salary file as paid", "Paid" step |
| L5, L6, L7 (left table) | "paid to that day", "paid from that day" in the reasons column |
| x-audit, audit, audit-log, audit-checked | January 2026 entries beside October screens; "not a legal proof"; "Edit one entry" |
| x-journals, x-trial | empty states |
| x-docs | "This page does not exist" |

Everything else (the `w8-*` sales, purchase, stock, tax, insights, learning, OKR sets and the `v-*` sets) was
captured with demo data but has **not** been re-read against these rules by the film session. Treat each as
unchecked.
