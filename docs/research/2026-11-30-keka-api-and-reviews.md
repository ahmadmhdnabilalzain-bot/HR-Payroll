# Keka: API reference and review-site findings (Firecrawl agent runs, 30 Nov 2026)

Source runs: Firecrawl agent jobs 01a22b1e-22a2-73ed-9870 (API), -7461-8885 (reviews). Retrieved 2026-11-30. Help-centre run saved raw beside this file.

## API (https://apidocs.keka.com, https://developers.keka.com)
- 98 documented request entries in 15 groups: Assets, BGV, Core HR (employees, groups, departments, locations, job titles, notice periods, exit reasons, exit requests, attendance punches), Documents, Expense (categories, claims, policies), Hire (jobs, candidates, scorecards, preboarding), Leave and Attendance (requests, balances, plans, attendance, shift policies, holiday calendar, penalisation policies, weekly-off policies), PMS (goals, badges, praise, review cycles, reviews), PSA (clients, projects, phases, allocations, tasks, time entries), Payroll (salary components, pay groups, pay cycles, pay register, pay batches, payments, pay grades, pay bands, salaries, FnF, bonus types), Requisitions, Skills.
- OAuth 2.0 style token, bearer access, 50 requests per minute per endpoint, scopes: Employee and Org, Leave, Attendance, Payroll, Timesheet, Performance.
- API is an add-on needing a subscription. No webhook group found in the reference. No India/UAE difference documented. Partner integrations need a partner programme sign-up.

## Reviews and ratings (snapshots)
- G2 4.4/5 (2,533 reviews), page lists Arabic among supported languages and 29 Middle East reviews; Capterra 4.4/5 (93); Software Advice 4.4/5 (162; support 3.9, value 4.1); TrustRadius 7.1/10 (37; 12 UAE installations out of 754 in its usage panel); Gartner Peer Insights 70 reviews. Google Play 4.3/5 (38.7K), Apple 4.8/5 (8K, India store).
- Pricing on review sites: from $20 per user per month (G2, Capterra, GetApp). Conflicts with a $199 per month for 50 employees figure on a Keka UAE listicle; do not quote either as Keka's price.
- Repeated complaints (quotes in the raw run): limited customisation, reporting and dashboard limits, slow or laggy at times, support responsiveness, mobile app bugs and login, UI feels dated.
- No independent UAE customer review found. Mobile apps list English plus Indian languages (Android: English, Telugu, Tamil, Hindi, Kannada, Japanese).
- Keka Hire is a module in the Keka mobile app, not a separate app.

## Keka help centre (98 articles; raw in the neighbouring file)
UAE/GCC-tagged articles include: 2-factor authentication, End of Service Gratuity in GCC, gratuity on 365 days, gratuity calculation for 5/6-day weeks, DEWS contributions (DIFC), GCC social insurance, annual leave advance, sick-leave payment for GCC, air-ticket benefits (including multi-year and last claim date), duty resumption after extended leave. Global: age-based leave restriction, instant comp-off, overtime approval chain, early-leaving penalisation, geo-location alerts, kiosk, biometric integration, bulk regularisation, expenses and travel with advances and category-level approval chains, helpdesk. No article found for WPS, SIF, GPSSA, Emiratisation.
