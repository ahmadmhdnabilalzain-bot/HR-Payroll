# Keka research: sources log

Retrieved 2026-11-30 using Firecrawl (`firecrawl_scrape`, `firecrawl_search`). Direct `curl` to keka.com was refused by the sandbox proxy (HTTP 403), so every page came through Firecrawl, which often served its own cache (cache dates 2026-11-28 to 2026-11-30 shown in tool metadata).

Method note: most pages were read with Firecrawl's `query` format, which returns a model-written extraction of the page, not raw text. Two pages (homepage, US pricing partly) were returned as full markdown or near-full text. This means: quoted strings are Keka's wording as relayed by the extractor; "not on the page" statements are weak. The `last modified` column is the page's own `modifiedTime` metadata.

Which country site a page belongs to is checked from the URL prefix and the page's `language` meta (`en-AE` for `/ae/`, `en` for root and `/us/`). The homepage serves a geo banner saying the root site is the India site. No `/timekeeping` check was made on the root domain; the sitemap shows `keka.com/ph/timekeeping` is the Philippines page (that is the redirect the owner remembered).

## A. Sitemaps (structure of keka.com)

| ID | URL | Result |
|---|---|---|
| S01 | https://www.keka.com/sitemap.xml (redirects to sitemap_index.xml) | Read. Index of: post-sitemap1-3 (blog), page-sitemap1-6, library-tool, customer_story, glossary_term1-4, hr_template1-3, hr_toolkit_category, industry, hr_conclave_cities, whitepaper, use_cases, hr_research_report, newsletter, hr-toolkit. |
| S02 | .../page-sitemap1.xml | Read. Mostly `/us/` pages (50-state compliance), plus `/ae`, `/sa`, `/kw`, `/om`, `/bh`, `/qa`, `/ph` home pages and product slugs: talent-suite, people-os, okr-software, 360-degree-review-software, skills-management-software, learning-management-system, helpdesk, screening-interviews, employee-onboarding-software, timesheet-software, rewards-and-recognition, talent-sourcing, psa-software, managed-services, India compliance (Acts, public holidays, minimum wages). Locale payroll pages: `/sa/payroll-processing`, `/kw/payroll-processing`, `/om/payroll-software`, `/ph/hris`, `/ph/hr-software`, `/ph/timekeeping`, `/ph/expense-management-software`. |
| S03 | .../page-sitemap2.xml | Fetched; too large for the tool, saved to disk and only grepped for Gulf URLs: `/ae/hr-analytics-software`, `/ae/terms-of-services`, `/ae/workforce-management-software`, `/ae/pricing`. Not otherwise read. |
| S04 | .../page-sitemap4.xml | Fetched; same, saved to disk, not read beyond the Gulf-URL grep. |
| S05 | .../page-sitemap3.xml | Read. UAE and Gulf product pages: `/ae/payroll-analytics`, `/ae/expense-management-software`, `/ae/payroll-compliance`, `/ae/payroll-software`, `/ae/compensation-planning-software`, `/ae/payroll-processing`, `/ae/signup`, `/ae/applicant-tracking-system`, `/ae/support`, `/ae/offer-management`, `/ae/recruitment-management-software`, `/ae/privacy-policy`, `/ae/cookie-policy`, `/ae/employee-document-management`, `/ae/security`, `/ae/time-and-attendance-software`, `/ae/one-on-one-meeting-software`, `/ae/data-protection-addendum`, `/ae/service-level-agreement`, `/ae/best-hr-software-in-uae`, plus `/sa`, `/kw`, `/qa`, `/om`, `/bh` copies of payroll-software, payroll-processing, payroll-compliance, payroll-analytics, compensation-planning-software, expense-management-software. Also keka-ai, hr-software-for-construction-in-mea, AE ambassador programme, global product slugs (candidate-experience-software, resource-management-software, project-billing-software, psa-analytics, deal-management-software, leave-management-system, employee-self-service-portal, payroll-analytics, expense-management-software). |
| S06 | page-sitemap1 + page-sitemap3 (combined reference) | Used in the inventory for "listed only" product slugs. |
| S07 | .../page-sitemap5.xml and page-sitemap6.xml | Read. India compliance forms and acts, `/compare/*` and `/alternative/*` competitor pages, US calculators, `/best-*` listicles, `/security`, `/pulse-surveys`, `/gcc`, `/continuous-feedback`, `/employee-finances`, `/employee-profiles`, `/employee-loans-salary-advances`, `/offer-management`, `/one-on-one-meeting-software`, `/opportunity-management-software`, `/keka-vs-*` pages. Mostly SEO content, not product. |

Sitemaps not opened: post, library-tool, customer_story, glossary_term, hr_template, hr_toolkit, industry, whitepaper, use_cases, hr_research_report, newsletter.

Locale footprint from the sitemaps: India (root), US (`/us`), UAE (`/ae`), Saudi (`/sa`), Kuwait (`/kw`), Oman (`/om`), Bahrain (`/bh`), Qatar (`/qa`), Philippines (`/ph`). A `/gcc` page also exists.

## B. Product and site pages read

| ID | URL | Country site | Last modified | What was found | Status |
|---|---|---|---|---|---|
| S08 | https://www.keka.com/ | Root (India default; geo banner) | 2026-11-17 | Module list (India payroll, HRIS, hiring, time, performance, PSA), Keka AI, 100+ integrations, SOC2/ISO 27001/GDPR badges, "12,500+ companies", "global platform ... native payroll and country compliance across supported geographies" (no country list) | Read, full markdown |
| S09 | https://www.keka.com/pricing and https://www.keka.com/ae/pricing | IN root; AE | 2026-08-07; 2026-10-15 | Pages load, but no price content extracted (tables rendered client-side; one retry with `waitFor` and no cache also empty) | Empty |
| S10 | https://www.keka.com/ae | UAE | 2026-11-17 | UAE module list; Emirates ID/visa/work permit/labour-card expiry; Emiratization ratios to MOHRE; 120+ biometric devices; geofence; offline kiosks; 24x7/12h shifts; separate payroll per trade licence; WPS SIF; gratuity/EOS; Ramadan hours | Read |
| S10b | https://www.keka.com/ae/payroll-processing | UAE | 2026-08-26 | Title and meta ("WPS-Ready Payroll Processing ... zero rejections") only; extractor returned no body | Empty body |
| S11 | https://www.keka.com/ae/payroll-software | UAE | 2026-09-10 | Full UAE payroll feature list and UAE FAQ (WPS, GPSSA, EOSB, sick leave payout, air tickets, UAE data hosting claim, SOC2/ISO) | Read |
| S12 | https://www.keka.com/ae/payroll-compliance | UAE | 2026-09-10 | WPS SIF, GPSSA, gratuity, overtime, pre-approval checks, audit records, statutory auto-updates | Read |
| S13 | https://www.keka.com/ae/payroll-analytics | UAE | 2026-09-10 | Headcount budgets, scenario planning, forecasting, benchmarking; no UAE-specific wording | Read |
| S14 | https://www.keka.com/ae/expense-management-software | UAE | 2026-09-10 | Expense policy, approvals, mileage, advances, OCR, ride reconciliation; SAP, QuickBooks, Xero | Read |
| S15 | https://www.keka.com/ae/best-hr-software-in-uae | UAE | 2026-09-02 | Listicle: Keka ranked first; "$199/month for up to 50 employees ... $4/month per additional employee"; "8500+ businesses"; "200 biometric devices"; lists Bayzat, Emirates HR, Gulf HR, Jisr, HiBob etc. as peers; "ideal choice for small and medium-sized organizations" | Read |
| S16 | https://www.keka.com/us/pricing | US | 2026-11-23 | Plan names and per-plan feature lists: Foundation, Growth + add-ons, Hire Pro/Advanced, PSA Basic/Pro/Advanced; no dollar prices extracted; +1-940-236-3676 | Read |
| S17 | https://www.keka.com/ae/security | UAE | 2026-08-26 | Azure and AWS, TLS, WAF, DDoS, OWASP, SOC 2 / ISO 27001 of hosts, 99.9% uptime, RPO/RTO, 45-day PITR, pen tests, GDPR. No UAE residency, SSO or MFA statement | Read |
| S18 | https://www.keka.com/ae/time-and-attendance-software | UAE | 2026-08-26 | Shifts, approvals inbox, kiosk/biometric, payroll sync, "GCC labor laws" | Read |
| S19 | https://www.keka.com/workforce-management-software | Root (page text: India) | 2026-11-17 | Attendance, leave, overtime, shifts, GPS and geo-fencing, approvals | Read |
| S20 | https://www.keka.com/hris | Root, country not stated | 2026-11-17 | HRIS capabilities list | Read |
| S21 | https://www.keka.com/hr-software | Root (India) | 2026-11-17 | Lifecycle, workflows, AI, helpdesk, integrations | Read |
| S22 / S23 | https://www.keka.com/keka-ai | Root | 2026-08-26 | 14 AI items; performance and engagement agents "COMING SOON"; MCP server; waitlist wording | Read |
| S24 | https://www.keka.com/performance-management-software | Root | 2026-08-26 | Goals/OKR, review cycles, 1:1 AI, career paths, 9-box, bell curve | Read |
| S25 | https://www.keka.com/helpdesk | Root (content partly US: "payroll in all 50 states") | 2026-11-17 | 50+ pre-built requests, SLA, routing, AI agent | Read |
| S26 | https://www.keka.com/expense-management-software | Root | 2026-09-09 | Same as S14 plus GL code mapping | Read |
| S27 | https://www.keka.com/payroll-software | India | 2026-11-17 | PF, ESI, PT, TDS, Form 16, LWF; global payroll/EOR mention | Read |
| S28 | https://www.keka.com/ae/compensation-planning-software | UAE | 2026-08-26 | Comp planning detail | Read |
| S29 | https://www.keka.com/ae/applicant-tracking-system | UAE | 2026-08-26 | ATS features; no UAE specifics; no named job boards | Read |
| S31 | https://www.keka.com/ae/hr-analytics-software | UAE | 2026-08-13 | HR analytics | Read |
| S31b | https://www.keka.com/ae/workforce-management-software | UAE ("MEA") | 2026-10-21 | WFM; GPS/geo-fencing quote | Read |
| S32 | https://www.keka.com/employee-engagement-software | Root | 2026-11-17 | Recognition, pulse, 1:1 | Read |
| S33 | https://www.keka.com/leave-management-system | Root (text targets UAE/GCC) | 2026-09-10 | Leave features; "all GCC countries" payout quote | Read |
| S34b | https://www.keka.com/ae/offer-management | UAE | 2026-08-26 | Offer letters, templates, salary breakup | Read |
| S35 | https://www.keka.com/hiring-software | Root | 2026-11-17 | AI hiring, analytics, headcount planning | Read |
| S36 | https://www.keka.com/employee-onboarding-software | Root | 2026-11-17 | Onboarding features | Read |
| S37 | https://www.keka.com/learning-management-system | Root | 2026-11-17 | LMS features | Read |
| S38 | https://www.keka.com/psa-software | Root (meta: "for US teams") | 2026-11-17 | PSA headings only (detail comes from S16) | Read |
| S39 | https://www.keka.com/marketplace | Root | 2026-09-21 | About 85 named integrations with Free/Pro labels; "Keka API access required" notes | Read |
| S45 | https://www.keka.com/gcc | Root | 2026-06-18 (publish) | Meta description only ("payroll, WPS compliance, gratuity ... for GCC"); extractor found no body text | Empty body |

## C. External sources

| ID | URL | Result |
|---|---|---|
| S40 | https://play.google.com/store/apps/details?id=com.keka.xhr | Read: 4.3 rating, 38.7K reviews, 1M+ downloads, updated 26 Nov 2026, six languages (English, Telugu, Tamil, Hindi, Kannada, Japanese; no Arabic), feature list, two sampled complaints |
| S41 | https://developers.keka.com | Loads (ReadMe site titled "Keka API"); home page returned no endpoint list. Reference pages not explored. Gap |
| S42 | https://www.g2.com/products/keka-hr/reviews | Redirected to the G2 Core HR category page. Keka 4.4 / 2,533 reviews; five category-wide complaints; no UAE mention. No Keka-specific review text read |
| S43 | https://help.keka.com (resolves to /hc/en-us) | Home index only: Admin Help Center sections, Video Academy, webinars, handbooks, release notes. Articles not read. Release notes content not read |
| S44 | https://www.capterra.com/p/165559/Keka-HR/reviews/ | 404 (guessed URL). Not retried |
| S46 | Firecrawl web search "Keka HR UAE pricing AED per employee per month" | Snippets only: keka.com/us/pricing, keka.com/ae/best-hr-software-in-uae, kredily.com/keka-pricing (competitor, unverified), greytHR "Keka alternatives UAE & GCC" (competitor), a Scribd PDF copy of a Keka price list (INR, unverified). None opened. |

## D. Blocked, empty or not done

- Direct HTTP to keka.com: blocked by sandbox proxy (403); worked only through Firecrawl.
- Empty extractions: `/pricing`, `/ae/pricing` (price tables not rendered), `/ae/payroll-processing`, `/gcc`.
- Not read at all: `/ae/support`, `/ae/sub-processors`, `/ae/data-protection-addendum`, `/ae/service-level-agreement`, `/ae/recruitment-management-software`, `/ae/employee-document-management`, `/ae/one-on-one-meeting-software`, `/sa|kw|om|bh|qa/*` pages, `/ph/*`, `/okr-software`, `/360-degree-review-software`, `/skills-management-software`, `/pulse-surveys`, `/rewards-and-recognition`, `/timesheet-software`, `/employee-self-service-portal`, `/employee-document-management`, `/employee-loans-salary-advances`, `/employee-finances`, `/talent-suite`, `/people-os`, `/managed-services`, `/hr-software-for-construction-in-mea`, `/best-payroll-software-in-the-uae`, customer stories, blog and release-note posts, whitepapers, `/security` (root).
- Review sites not read: Capterra, Software Advice, GetApp, Trustpilot, TrustRadius, Gartner Peer Insights, AmbitionBox, Apple App Store.
- Help-centre articles, API reference, product release notes: not read.
- Three Firecrawl background agents (API docs `kxtt4z8hc`, help centre `kbj325aeg`, review sites `kqbk0s1ty`) were started. Their output goes to the main conversation, not to this file, and may arrive only after the user's next message.

## E. Counts

- Distinct URLs fetched successfully with usable content: 33 product/site pages (S08, S10-S21, S22/S23, S24-S29, S31, S31b, S32-S39 as listed, plus S16, S17) plus 7 sitemap files plus 4 external pages = about 44 fetches with content. Add 6 fetches that returned empty or 404 (S09 x2 incl. retry, S10b, S45, S44, S42 redirected) and 1 search.
- Inventory table rows: about 260, of which roughly 200 are distinct features once the UAE claims that are cross-listed in several module tables are de-duplicated.
- This is roughly twice the ~20 pages of the earlier comparison, but it is still a sample of Keka's roughly 6,000 indexed URLs. Most of those are India/US compliance SEO pages and are not product features.
