# Pension (GPSSA) sources: UAE nationals, private sector (1 Dec 2026)

Branch claude/b5-pension. Every number used by the rule packs must appear
here with its URL, article or table, effective date and retrieval date.
Wording in the product is "as we read it", with the source shown. Nothing
here claims acceptance, approval or compliance by any authority.

## Retrieval status today (1 Dec 2026)

| Source | URL | Retrieved today? | Note |
|---|---|---|---|
| Decree-Law 57/2023 (English text) | https://uaelegislation.gov.ae/en/legislations/2254 | NO: Cloudflare "Attention Required" challenge (HTTP 403) from this session | Quotes below are from a read on 26 Nov 2026 (docs/research/2026-11-26-gpssa-primary.md). Not re-verified today. Not worked around. |
| Federal Law No. 7/1999 (English text) | https://uaelegislation.gov.ae/en/legislations/1111 | NO: same 403 challenge | Quotes from 26 Nov 2026 read. Not re-verified today. |
| GPSSA FAQ | https://gpssa.gov.ae/pages/en/help/faq | YES, 1 Dec 2026 (HTTP 200, undated live page) | Used for the January rule, payment window and late charge. |
| GPSSA news on contribution payment | https://www.gpssa.gov.ae/pages/en/media-center/news/gpssa-insureds-contribution-payment-may-be-extended-15th-day-each-month | Not re-fetched today | From the 30 Nov 2026 note; the 11/15/2.5 split is repeated from it. |

## Values in the rule pack (packages/engine/src/rules/gpssa-pack.ts)

| Value | Figure | Article or table | Effective | Status today |
|---|---|---|---|---|
| DL57 employee share | 11% of subscription account salary | DL57 Art 4(1)(a) | 31 Oct 2023 | Statute read 26 Nov 2026; not re-fetched |
| DL57 employer share | 15% | DL57 Art 4(1)(b) | 31 Oct 2023 | Statute read 26 Nov 2026; not re-fetched |
| Government support, private sector | 2.5% of the employer share, salary under AED 20,000 | DL57 Art 4(1)(b) | 31 Oct 2023 | Statute read 26 Nov; u.ae line (14 Oct 2026) per 30 Nov note. Cabinet change: not found (UNCONFIRMED whether one exists) |
| DL57 salary limits | min AED 3,000, max AED 70,000 | DL57 Art 5(2) | 31 Oct 2023 | Statute read 26 Nov; not re-fetched |
| DL57 January fixing | salary of January, or joining month | DL57 Art 10(2); GPSSA FAQ "In the Private Sector: The Insured's contribution salary on the month of January of each year" | 31 Oct 2023 | FAQ read 1 Dec 2026: CONFIRMED |
| Payment window | from the 1st of the following month, may be extended to the 15th | GPSSA FAQ (payment section) | undated | FAQ read 1 Dec 2026: CONFIRMED |
| Late payment charge | 0.1% a day, capped at the value of the overdue contributions | GPSSA FAQ; DL57 Art 11(4) | undated | FAQ read 1 Dec 2026: CONFIRMED |
| Law 7 employee share | 5% | Law 7/1999 Art 2 | 28 Apr 1999 (amendments not read) | Statute read 26 Nov; not re-fetched |
| Law 7 employer share | 15% | Law 7 Art 2 | as above | as above |
| Law 7 salary limits | min AED 1,000, max AED 50,000 | Law 7 Art 1(d) | as above | as above; GPSSA FAQ table consistent |
| Contribution salary base | basic plus regular allowances in the contract | GPSSA FAQ, private-sector component list | undated | Confirmed as GPSSA's stated position; exact allowance list not in a regulation read: UNCONFIRMED at the margin |

## Not confirmed: do not use as numbers

- Any Cabinet decision changing the AED 20,000 threshold or the 2.5% support.
- Any ministerial change to the DL57 or Law 7 limits.
- Abu Dhabi Pension Fund rates and definitions (Abu Dhabi private-sector Emiratis are covered by ADPF per the GPSSA and u.ae statements noted 30 Nov 2026; ADPF rates not researched).
- GCC home-country rows beyond Bahrain, Oman, Saudi Arabia, Kuwait, Qatar (see docs/research/2026-11-30-pension-dews-sources.md, UAE-015).
- Any DIFC DEWS figure (out of scope for this branch).

## What is shown on screen

Each line is labelled "as we read it" with its source and status. A line
whose source is UNCONFIRMED shows "Not computed" with the reason. Nothing is
shown as accepted or compliant with any authority.
