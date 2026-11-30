# Bayzat research: sources fetched

Retrieval date for everything below: 2026-11-30 (Firecrawl served some pages from cache; cache timestamps were 2026-11-28 to 2026-11-30). Companion file: `2026-11-30-bayzat-feature-inventory.md`.

## How the pages were read

- Tools used: `firecrawl_scrape`, `firecrawl_search`. The MCP tools `firecrawl_map` and `firecrawl_crawl` were not exposed to this session (the `firecrawl:firecrawl-map` and `firecrawl-crawl` skills exist but I did not invoke them), so there was no crawl. I built the page list from the site's navigation links (home page `links` output), the HTML sitemap at /sitemap (fetched late; it is stale, see below), the `/features` page, the help-centre category index, and web searches. `firecrawl_agent` was not used.
- Verbatim checks: strings in quotation marks from `query` extractions are near-wording. Verified verbatim with `directQuote`: /payroll (gratuity, SIF, 100 templates, 130 currencies), the LMS-page pricing sentence, the /integrations/all plan sentence, and the AWS Marketplace page (full markdown).
- "Q" = read with Firecrawl's `query` format (an extraction of the full page according to a prompt asking for every feature, FAQ answer, limitation and pricing statement). This is not a verbatim copy and can miss items. "MD" = full markdown read. "L" = links list. "S" = search results (snippets only).
- Plain `curl` was not used; all fetches went through Firecrawl.

## A. bayzat.com product pages (all read OK)

| URL | Method | What was found |
|---|---|---|
| https://www.bayzat.com/ | MD + L | Full nav tree (platform, solutions, resources), FAQ (pricing, support, implementation 2-4 weeks, SSO, AI), 4,000+ companies claim, ISO 27001:2022 and SOC 2 Type 2, apps links, KSA site link |
| https://www.bayzat.com/features | MD | Feature index (24 tiles) |
| https://www.bayzat.com/hr-software | MD | Core HR overview and long FAQ (features, labour-law handling, self-service, integrations, SSO) |
| /time-off | Q | Leave types, accrual, calendar sync, approvals, Muqeem, data residency |
| /attendance | Q | GPS, face recognition with liveness, biometrics, overtime rules, regularisation |
| /shift-scheduler | Q | Scheduler, conflict validation, notifications, AI shift reports |
| /employee-records | Q | Document types, expiry reminders 90/60/30/7, company assets |
| /onboarding-offboarding | Q | Task automation, visa and IT setup, offboarding |
| /employee-self-service | Q | ESS portal and app functions |
| /hr-letter-requests | Q | Letter templates, approval, signed letters |
| /applicant-tracking-system (served as /hiring-talents) | Q | ATS, AI CV ranking, video interviews, 50+ job boards |
| /performance-management | Q | Goals, 360, continuous feedback, AI reviews, analytics |
| /employee-survey | Q | Survey templates, pulse, AI analysis, Arabic |
| /payroll | Q | WPS/SIF, GOSI, EOSB, 130+ currencies, 100+ templates, loans, accounting |
| /payroll-processing | Q | Short feature list, MOL verification, one-click pay |
| /finance | Q | Cards, AP, global payroll, unified spend view |
| /accounts-payable | Q | Payments suite, JP Morgan AED account, 30 global accounts |
| /work-expenses | Q | Receipt OCR, approval chains, payroll reimbursement |
| /corporate-cards | Q | Mastercard virtual and physical cards, limits, recovery via payroll |
| /cross-border-payments | Q | Multi-currency accounts "powered by J.P Morgan Bank", host-to-host |
| /health-insurance | Q | Group health insurance admin, telemedicine, pharmacy, mental health |
| /employee-benefits | Q | Benefits, fitness challenges, Perks |
| /individual-health-insurance | Q | Personal and family plans |
| /car-insurance | Q | Motor insurance quotes and claims |
| /bayzat-studio | Q | Four products: workflows, service desk, integrations, apps; "90+ integrations" |
| /bayzat-apps | Q | AI app builder, marketplace, solution engineering |
| /workflows | Q | Event-driven workflows, branching, audit trail |
| /integrations | Q | "80+ integrations", Xero, QuickBooks, Tally, Lulu, SAB, Transfermate |
| /task-manager | Q | Task lists, automation |
| /employee-ticketing | Q | Service desk, request types |
| /ai-knowledge-hub | Q | Knowledge Hub, 60 languages |
| /ai-reporting | Q | Natural-language reports, scheduled reports, "Coming Soon" saved dashboards |
| /ai-assistant | Q | Assistant, writing assistant, insurance assistant, nutritionist chat |
| /accounting-integration | Q | Payroll to accounting |
| /learning-management-system-software | Q | LMS app and Studio-bundle pricing statement |
| /payroll-tax-calculator-software | Q | Multi-country tax app |
| /leave-salary-report-software | Q | Leave salary report app |
| /timesheet-billing-software | Q | Timesheet billing app |
| /organization-chart-software | Q | Org chart app |
| /employee-events-software | Q | Events app |
| /security | Q | Certifications, 99.9% uptime, pen tests, MFA, data residency |
| /why-bayzat | Q | General claims ("50% less time on repetitive tasks") |
| /customer-service | Q | Channels, "back to you within 15 minutes", named account managers |
| /ar/ksa | Q | KSA GOSI, WPS, Mudad, Muqeem, EOS, Arabic; Arabic FAQ incl. pricing |
| /integrations/all | Q | Full integration list, "Integration availability depends on your Bayzat plan" |
| /blog/payroll-software-bayzat/ (published 2026-05-25) | Q | UAE and KSA compliance table incl. DEWS and Emiratisation tracking; AI "not sold as add-ons"; "UAE-hosted data" |

Added after review:

| URL | Method | What was found |
|---|---|---|
| https://www.bayzat.com/sitemap | L | HTML sitemap, 80 links: core pages, 25 solution pages, insights pages, `/timesheets`, `/medical-insurance`, `/health-insurance/family`, `/health-insurance/group/group-insurance-application`, 19 insurer plan pages, 7 emirate pages, blog, case studies, `/uae-labour-law`, `/how-to-hire-in-the-uae`. It omits Studio, AI, apps, finance, integrations and ATS pages, so it is stale and not a completeness check |
| /timesheets | Q | Project timesheets, billable vs non-billable |
| /insights-payroll, /insights-insurance | Q | Aggregate market insight pages |
| /health-insurance/insurance-companies | Q | 19 insurers named, plan filter |
| /integrations/all (directQuote re-read) | Q | Verbatim "Integration availability depends on your Bayzat plan..." |
| /learning-management-system-software (directQuote re-read) | Q | Verbatim bundle pricing sentence |
| /payroll (directQuote re-read) | Q | Verbatim gratuity, SIF, 100 templates, 130 currencies |

## B. bayzat.com pages that were blocked, missing or empty

| URL | Result |
|---|---|
| https://www.bayzat.com/sitemap.xml | HTTP 404 |
| https://www.bayzat.com/pricing | HTTP 404 (no public price page) |
| https://www.bayzat.com/accounts-receivable | HTTP 404, although /features links to it and lists "Accounts Receivable" |

## C. Bayzat help centre (bayzathelp.zendesk.com/hc/en-gb, Zendesk)

| URL | Method | Found |
|---|---|---|
| /hc/en-gb | L | 19 category links and 10 featured articles |
| /categories/13875524898321-PAYROLL | Q | Sections: payroll management, processing (Lulu Exchange, Transfermate, SAB, Mudad), settings (daily wage calculator, monthly settings), accounting integration, Bayzat Payment Solution. Article titles under sections were collapsed and not returned |
| /categories/13875523693457-ATTENDANCE | Q | Timesheets, static attendance, shift scheduler |
| /categories/13875495705233-TIME-OFF | Q | 6 article titles (hourly leave, accrual, probation restriction, approval flow) |
| /categories/14301868942481-GENERAL-SETTINGS | Q | Employee structures, logo, projects/clients, multiple workweeks, offices, departments, custom roles, approval flows |
| /categories/13875521544849-EMPLOYEE-RECORDS | Q | Invitations, documents, Muqeem integration, letter requests, permissions |
| /categories/14302077722897-COMPANY | Q | Company documents and assets |
| /categories/45105270786065-BAYZAT-STUDIO | Q | 15 titles: tasks, workflows (events, criteria, actions, outgoing integration), tickets |
| /categories/15589732140561-COMPANY-EXPENSES | Q | Corporate cards, expense transactions, trade accounts / AP |
| /categories/13875516862097-PERFORMANCE-MANAGEMENT | Q | Goal cycles, 360 reviews, catch-ups (12 titles) |
| /categories/19217060037393-...-ATS | Q | 13 titles (career page, hiring plan, AI note taker, offers) |
| /categories/13875549004561-BAYZAT-NEWSFEED | Q | 6 titles |
| /categories/13875547183377-BAYZAT-INSIGHTS | Q | AI dashboards and reports, scheduled report delivery, monthly usage report |
| /categories/17929536078993-COMPANY-SURVEYS | Q | Surveys, templates, engagement survey (sections only) |
| /categories/18317627989265-KNOWLEDGE-HUB | Q | 6 titles |
| /categories/14807574242961-EMPLOYEE-BENEFITS | Q | Wellness Hub, Perks |
| /categories/13875774833425-BAYZAT-INSURANCE | Q | 15 titles (cards, claims, pre-approval, telemedicine UAE and KSA) |
| /categories/13875451596689-...-IMPLEMENTATION-AND-ONBOARDING | Q | 23 titles incl. MFA, training, feature release 2024 and 2025 |
| /categories/29596098771601-BAYZAT-PARTNERSHIPS | Q | Partner services (Gotsdone, Mazeed, Taqnyat, Scope Solutions, Scaliify) |
| /categories/13875490394513-BAYZAT-WHO-ARE-WE | Q | Intro and module overview titles |
| /articles/33671021000465-Feature-release-2025 | Q | Dated 2025 release list (8 items) |
| /articles/36749794201617-Bayzat-AI-Dashboards | Q | Two limitation statements |
| /articles/40241982073361-Hourly-Rate-compensation-for-Overtime-policy | Q | "All Hours Worked" rule, fixed hourly rate |
| /articles/36824533837841-Bulk-update-employee-records | Q | Excel bulk update, field list, rules |
| /articles/35470926025105-Types-of-Employee-tickets | Q | Three ticket types |
| /articles/37199572061457-Bayzat-Payroll-Checklist | Q | Payroll settings and close steps, reports |
| /articles/53272867703441-Scoring-and-Calibration | Q | 360 scoring and calibration rules |
| /articles/48547299043857-Employee-Onboarding-Checklist | Q | Employee setup steps and policy assignment paths |
| /articles/27450784851345-Feature-release-2024 | Q | 2024 release list (about 20 items incl. split shifts max 2/day, digital business card, air-ticket encashment, non-AED salaries) |

Help-centre articles that exist (titles seen) but were not read: Feature release 2024, Training materials, How 360 Reviews Works, Peer Nominations, How to Write Prompts for AI Survey Generation, workflow articles, insurance articles, payroll settings articles, daily wage calculator, Bayzat Payment Solution, partner articles, and every article not listed above. Not read: the Arabic version of the help centre.

## D. Third-party and marketplace sources

| URL | Method | Found | Reliability |
|---|---|---|---|
| https://aws.amazon.com/marketplace/pp/prodview-7dxp2uti4ahqy (read twice) | Q, MD | Only price figure ($7.35, 12-month), per-seat model, devices billed separately, 14 G2-sourced reviews 4.6 | Vendor listing, primary |
| https://www.capterra.com/p/166098/Bayzat/ | Q | "Contact vendor for pricing"; 2 reviews, 5.0; one con about support and custom reporting | Review site |
| https://apps.apple.com/us/app/bayzat-benefits/id1057593226 | Q | Description, version history 16.5 to 18.3.1, 4.6 (35 ratings), English and Arabic | App store |
| https://play.google.com/store/apps/details?id=com.bayzat.benefits | Q | 3.5, 935 reviews, 100K+ downloads, three negative reviews quoted | App store |
| https://www.g2.com/products/bayzat-bayzat/reviews | Q | 14 reviews, 4.6, "Contact Us" pricing; 10 dislike remarks quoted (2021 to 2026); mostly dated | Review site |
| https://apitracker.io/a/bayzat | Q | "We don't yet have enough API information for Bayzat" | Aggregator |
| https://ovi-me.com/blog/bayzat-uae-hr-insurance-ai-platform-2026 | Q | "AED 55 to AED 95+" estimate; "does not publish pricing"; published 2026-06-29 (page metadata says 2026-05-11); author is a competing ATS vendor | Secondary, interested party |
| https://saasrat.com/products/bayzat-benefits | Q | Quote-based; GCC-only; 4-12 week implementation (verified 2026-06-09) | Aggregator |
| https://www.greythr.com/middle-east/blog/greythr-vs-bayzat/ | Q | Competitor claims on Bayzat cons and pricing tiers; published 2026-09-28 | Competitor-authored; treat as unverified |

## E. Searches run (snippets only, not counted as pages read)

1. "Bayzat pricing per employee per month AED plans" - 8 results (ovi-me, proziyo, saasrat, neuralhr, capterra, research.com, attendux, teamflect). Snippets only; contradictory price figures ($7, $8, AED 55-95). Not opened except ovi-me and saasrat.
2. "Bayzat API developer documentation REST API webhooks" - 8 results, no developer portal; led to /integrations/all, apitracker.
3. "Bayzat Emiratisation GPSSA pension UAE nationals payroll" - general results, none about Bayzat.
4. "Bayzat review cons limitations missing features complaints" - led to greytHR, Capterra, Glassdoor (employee reviews, not product, not opened), wesuggestsoftware, Slashdot (not opened).
5. "site:bayzat.com GPSSA OR Emiratisation OR NAFIS" - Bayzat blog and guide pages on Emiratisation; led to /blog/payroll-software-bayzat/.
6. "site:bayzat.com blog announcing launch new feature Bayzat 2026" - generic HR blog posts, no release-announcement posts found.
7. "Bayzat AWS Marketplace listing pricing" - led to the AWS page.

## F. Tried and blocked or empty

| URL | Result |
|---|---|
| https://www.g2.com/products/bayzat/reviews | Redirected to the generic G2 category page (wrong slug). Retried with `bayzat-bayzat`: worked, see section D |
| https://www.softwareadvice.com/hr/bayzat-profile/ | HTTP 404 (guessed URL; the real profile URL was not found) |
| https://www.youtube.com/watch?v=WXagp4Xo-6Y (Bayzat product video linked from AWS page) | Transcript tool failed: "Sign in to confirm you're not a bot". Not obtained |

## G. Not covered (coverage gaps, be careful with absence claims)

- No crawl: /sitemap.xml is 404; the HTML /sitemap is stale; no map tool was used. Pages not linked from the nav may exist.
- Read but not exhaustively: insurer plan pages (19 `/plans` pages in the sitemap: not read), the insights HR page (/insights-hr not read), group insurance application page and family plans page (not read).
- Not read (attempted: none; not attempted): solutions pages by company size, role, industry and lifecycle (about 25 pages, expected to repeat feature lists); case studies; blog (hundreds of posts; only one read, plus snippets); white papers; HR tools, glossary and templates; careers; product-tour video; get.bayzat.com landing pages; /plan-reviews; Arabic pages beyond /ar/ksa; terms and master subscription agreement (these may state service limits); Billing help article and most help articles.
- Not attempted: Trustpilot, Gartner Peer Insights, Reddit and LinkedIn threads, Glassdoor product mentions (snippets only seen).
- Attempted and failed: YouTube transcript (bot check), Software Advice (404).
- No logged-in product access, so UI depth, limits, reports available, and which features sit in which plan are unknown.
- Query-extraction was an LLM summary of each page; wording in the inventory is close to the source but not verbatim, apart from the quoted strings.
- Several features exist only as marketing copy (AI video interview, AI app builder, nutritionist chat, sentiment analysis, bias detection). No independent evidence they work as described.
- Plan and tier names: none found anywhere, so no per-plan inclusion table is possible.

## H. Counts

- Pages read successfully: 51 bayzat.com pages (46 + sitemap, timesheets, insights-payroll, insights-insurance, insurance-companies; re-reads not double counted) + 29 help-centre pages (index, 19 categories, 9 articles) + 9 external pages (Capterra, G2, App Store, Google Play, apitracker, OVI, SaaSrat, greytHR, AWS Marketplace) = 89 distinct pages.
- Pages returning 404, redirect or no useful content: 5 (sitemap.xml, /pricing, /accounts-receivable, Software Advice, first G2 URL); plus 1 blocked tool call (YouTube).
- Searches: 8 (7 earlier plus "bayzathelp.zendesk.com Feature release-2024").
