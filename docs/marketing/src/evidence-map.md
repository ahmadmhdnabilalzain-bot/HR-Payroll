# Evidence map for MubinFlow-vs-Bayzat-Keka.pdf

Rebuild: `PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers flock /tmp/claude-0/media.lock nice -n 19 node docs/marketing/src/build.cjs`

Competitor footnotes. FA = `docs/research/2026-11-29-competitor-features-a.md` line; B3 = `-features-b3.md`; SA = `-screenshots-a.md`; AP = `competitor-advantage-product.md`; AT = `competitor-advantage-trust.md`. All retrieved 29 Nov 2026. Tier: vendor page or help centre (1), review site (2).

| Fn | Source | Tier | Repo evidence |
|---|---|---|---|
| 1 | Bayzat payroll page | 1 | FA106, FA107, FA119 (gratuity, settlement report, SIF); B3 section 5.1 (one-click approval, accounting journals) |
| 2 | Bayzat HR software page | 1 | FA203 (audit trails), FA197 (ERP); FA131 is the cross-border page (heading only), FA121 bank connectivity |
| 3 | Bayzat time-off page | 1 | FA87 (multi-level approvals) |
| 4 | Bayzat Studio apps list | 1, names only | FA64, FA212 (Violation Management app), FA40 |
| 5 | Bayzat help centre, Lulu Exchange | 1 | FA122 (funds confirmation, payment status) |
| 6 | Bayzat integrations page | 1 | FA196 (Xero, QuickBooks, Tally) |
| 7 | Bayzat insurance and corporate cards | 1 | FA136, FA143 |
| 8 | Bayzat App Store listing; payroll page | 1 | AP section 2 G2 and G5 (S1, S5: app supports Arabic and English) |
| 9 | Keka payroll processing page | 1 | FA605 (maker-checker, approval workflows), FA606 (full-and-final), FA608 (journals), FA579 (audit ready) |
| 10 | Keka UAE payroll page | 1 | FA619 (SIF), FA670 (GPSSA), FA677 (ERP), FA619 (AI-powered error checks); AT G08 (10,000+ organisations) |
| 11 | Keka UAE page | 1 | FA669 (Emiratization, vendor claim), FA600 (120+ devices), UAE trade licence line at FA609 |
| 12 | Keka help centre | 1, title only | SA row K19 and line 175 (article title on hiding profile details) |
| 13 | Keka profile on G2 | 2 | AP G5 (S8: Languages Supported lists Arabic) |
| 14 | Bayzat security page; Keka DPA | 1 | AT G01 (S1, S3: ISO 27001, SOC 2); AT G08 (Bayzat 4,000+) |
| 15 | Keka AI, hiring, performance; Bayzat ATS | 1 | FA684 (AI with source citation), FA636, FA640, FA149 |
| 16 | Keka UAE pricing page | 1 | AP G2 (S7: mobile app line) |
| 17 | Bayzat accounts payable page | 1 | FA138 |
| 18 | Bayzat employee records page | 1 | FA201 (custom roles) |
| 19 | Keka home and marketplace pages | 1 | FA677, FA196-style named integrations at line 'Xero, Stripe, Salesforce...' (Keka section, Accounting) |

MubinFlow statements (build records, not for client use): `docs/verification/2026-11-29-feature-inventory.md` rows 24.01 (why this number), 24.02 and `packages/engine/src/payroll/not-computed.ts` (17 lines), 24.03 and `packages/api/src/payroll/chain.ts` (no repeat signer), 24.05 (packs, four samples), 24.06 and 21.13 (hide amounts), 24.08 (hash-chained trail, verify), 20.01 to 20.07 (ledger), 23.03 (Arabic, not natively reviewed); LEDGER 24bt (Emiratisation and NAFIS, 67 rules), 24bz (one system, Arabic option), 24cd and 24cl (settlement document, leaver signs, cancellation lock), 24ce (warnings, web demo only, API not built). Gap table sections 1.7 and 1.9 give the honest limits (demo not wired to server; no direct bank payment, no native app, no named connectors, no multi-entity).

Things the PDF deliberately does not say: any pricing; any compliance or lawfulness claim; "they do not have X" (only "not shown"); anything from the Lulu fee article.
