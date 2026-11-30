# Evidence for the three sales sheets (30 Nov 2026)

Files: `MubinFlow-Why-MubinFlow.pdf` (2 pages), `MubinFlow-Comparison.pdf` (front and back), `MubinFlow-Features.pdf` (4 pages).
Rebuild: `bash docs/marketing/sales-src/make.sh`. Text lives in `sales-src/build_sales.py`; vendor cells and printed source numbers are read from `src/compare_rows.py`.
Appendices for the salesman: `MubinFlow-Comparison-Evidence.pdf` (was MubinFlow-vs-Bayzat-Keka.pdf) and `MubinFlow-Feature-Catalogue.pdf` (was MubinFlow-Features.pdf).
Screenshots in `docs/marketing/img/` were taken on 30 Nov from a production build of apps/web (vite preview), signed in as HR, 1440x900 at 2x, default tenant Zarqan Demo Bank (fictional); each is labelled "Sample data".

## Our claims, and where each is evidenced

| Claim on the sheets | Evidence (evidence-map row / screen-verification row / manifest id) |
|---|---|
| Held out of the file for no valid payment account; reason shown | em 13, 14; sv 14; manifest N10, 8.03; screenshot hide.jpg |
| Net pay change since last month, line by line | em 14 (NEW-14) |
| Entry fixes propose a corrected IBAN, name or date; changes only when accepted | em 13 (NEW-1) |
| WPS route per company with due date and late alert | em 4 (8.04+19.07) |
| File check on account numbers, routing and totals | manifest 8.03 |
| Hash-chained audit trail, verify check, break named by entry; detects, does not prevent, not a legal proof | em 2; sv 2 (page text says so; append-only by database trigger) |
| Read-only auditor seat that ends on a date, evidence room | em 8; sv 8 |
| Click a figure: rule, inputs, source status, PDF | em 1; sv 1 |
| Not computed marks (UAE national pension) | em 5; sv 5 |
| Preparer cannot sign; enforced on the server | em 11; sv 11 (packages/api/src/payroll/chain.ts, pay-run-chain test) |
| Expiry lists, visas and residence papers, PRO cases, register of government letters | manifest 3.03+19.06, 19.03, 19.04, 3.11+19.05; em 33 |
| Each inbox item opens the record, or the nearest page, that the role may open | apps/web/src/home/inbox/model.ts (target links resolve to a page the role can reach); not a numbered em row |
| One decisions inbox; sign-off chains; signing rules; letters with check code | manifest 9.04, 16.04+16.05, 3.09, 3.05; em 31 |
| Ledger inside: journal posted once, trial balance, periods, close signed by a second person, closed month locked | em 3, 17; sv 3 (P and L and balance sheet are NOT claimed) |
| Bank statement match, preparer and signer differ | em 16 |
| Hide amounts: screens, PDFs, exports held back or masked; IT seat shows no pay | em 7; sv 7 and the IT sweep (93 pages, none shows an amount) |
| Sector profiles bank, insurer, construction; construction adds site crews, trades, crew papers; insurer adds regulated roles and commission pages | em 9; sv 9 |
| Emiratisation: what one hire changes | em 6 |
| Register of personal data, requests, retention run | em 10 |
| Import check reads a sample file row by row | manifest 1.18 |
| What-if on a copy; rule change preview | manifest 7.18, 21.11+24.10; em 44 |
| Journal export with the client's own account codes | manifest N16 |
| API keys and webhooks in Setup | manifest 21.06 |
| Arabic payslip and report PDFs | em 46 |
| Phone layouts, four themes | manifest 23.04+NEW-21 |

## Vendor cells on the comparison front

Status marks use only: shown in the demonstration (ours), documented by the vendor, not documented in the pages we read. Source numbers are the printed numbers of the Evidence sheet. "Documented by the vendor" is used for Keka's maker-checker page (India, source 19) and for both vendors' WPS file generation and checks (Bayzat 1, Keka 14). Every other vendor cell is "not documented", never "does not have". Grading notes: `evidence-map.md` ("Grading notes").

## Where they are ahead (front, lower block)

Taken from the evidence map's "Where they are ahead" list: native apps, direct payment, AI assistants, applicant-tracking depth, several entities and currencies, UAE-national pension (Keka documents GPSSA; ours is Not computed). Source numbers: 12 and 21 (apps), 10 and 14 (payment), 8 and 18 (AI), 9 and 19 (hiring), 13 and 1 (entities, currencies), 14 (GPSSA).

## Left out on purpose

- Any customer reference, price, or claim that a bank was consulted (no repo statement supports "built with UAE banks' workflows in view").
- "Switching" items: prior-payroll import with opening balances (held, held-until-built.md); duration of migration (no basis; the sheet says it is agreed per client).
- Items on the build list (available at handover): not listed by name on the new sheets; the Catalogue names them.
- Any statement that the WPS file is accepted, or that a rule, figure or product meets a legal, regulatory or certification requirement.
- Hospitality and logistics profiles; work-from-home agent; deduction basis; suspension (all held).

## Added 30 Nov (technical set)

Files: `MubinFlow-Technical-Brief.pdf` (3 pages), `MubinFlow-25-Reasons.pdf` (3 pages, 30 reasons; the file name keeps the owner's requested title), and the Comparison front now has a technical-depth panel. Claims are in `evidence-tech.md`.
Labels: BUILT (shown in today's demonstration or tested in code), INCLUDED AT HANDOVER (owner rulings 24cv, 24cx, 24db: promised, not in the demonstration, scope set in the agreement), COMING LATER (native iOS and Android apps, 24cz). Insurance brokerage is not mentioned (24cw); US-style benefits are not mentioned (24db). The device matrix is not cited (24cy moves it later). Technical panel cells for the open API (Bayzat: no developer portal found, inventory 9.14 and 19.10; Keka: API reference, sources 21 and 27) reuse existing numbered sources.
