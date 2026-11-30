# Competitor module catalogue for the UAE market

Internal working document, 30 Nov 2026 (LEDGER 24eb catalogue work). Not for customers. No compliance, certification or regulator-acceptance claim is made or implied anywhere in this file, and it carries no prices.

## 1. Method and limits (read first)

- Module names and one-line scope come from each vendor's own public product index pages, fetched on 30 Nov 2026. Scope lines are my own wording, derived from the page's own heading or tagline for that item. Nothing is copied from marketing text and no code was copied.
- Where a vendor page lists only a name, the scope line is inferred from the name and its heading on that page. Those rows are flagged `name only` in the scope cell.
- Fetch status per vendor:
  - FETCHED (page body read): Odoo, Zoho One, Workday, Oracle Fusion ERP and HCM, Microsoft Dynamics 365, Infor, Salesforce, ADP, Bayzat, Focus Softnet, SAP S/4HANA (SAP's own service-use description PDF, which lists capabilities; the SAP product page itself returned HTTP 403), SAP SuccessFactors (SAP's own learning course page, which names the suite modules).
  - EXCERPT ONLY (vendor page blocked automated fetch with HTTP 403 or a bot check; only names that a search excerpt attributed to the vendor's own domain are used, nothing added from recall): NetSuite, Sage, Epicor, UKG. Their rows are tagged `[excerpt]`. I did not try to get round the bot checks.
- Vendors found but dropped: Jisr (home page is built around Saudi Arabia requirements; UAE coverage not shown, so not used as a UAE-regional vendor).
- UAE-regional vendors used: Bayzat (page names UAE, KSA and GCC) and Focus Softnet (lists a Middle East region; head-office location not verified from the page, so it is described only as regionally active).
- Vendor counts in sections 3 and 5 are counts of vendors (14 companies, with SAP, Oracle and Microsoft each counted once) whose fetched page or excerpt explicitly names the capability. Where a page says only `Finance` (Oracle, Microsoft) the whole finance suite is counted for the finance families. Counts for the four excerpt vendors are low by construction, so every count is a floor, not an exact figure.
- Some pages carry marketing about AI agents and platform tooling (Workday, Salesforce, Microsoft, SAP). Those are summarised in one row per vendor, not listed one by one.

## 2. Modules by vendor (name, scope in my words, source)

### 2.1 SAP S/4HANA (SAP service-use description, grouped by area)

Source for all rows in 2.1: https://assets.cdn.sap.com/agreements/product-use-and-support-terms/service-description-guides/sap-s4hana-cloud-public-edition-and-grow-with-sap-s4hana-cloud-service-use-descriptions-english-v08-2025.pdf

| Vendor | Module | Scope (own words) |
|---|---|---|
| SAP S/4HANA | Core accounting (general ledger, multi-GAAP, asset accounting, inventory, project, overhead and production cost accounting) | Books, costing and period close in one finance core |
| SAP S/4HANA | Revenue, margin and lease accounting | Revenue recognition, margin analysis, transfer pricing, lease accounting |
| SAP S/4HANA | Receivables and payables processing (payments, open items, collections, credit, disputes) | Cash in and out, customer credit and dispute handling |
| SAP S/4HANA | Tax, document compliance, Intrastat, trade compliance | Tax determination, statutory document output, trade classification |
| SAP S/4HANA | Cash and liquidity, payment centralisation | Cash position and central payment handling |
| SAP S/4HANA | Fund accounting, grants, budgetary accounting | Public-sector style funds, grants and budgets |
| SAP S/4HANA | Manufacturing (definition, BOM, MRP, scheduling, production and process orders, backflushing, Kanban, analytics) | Plan and run production |
| SAP S/4HANA | Quality (planning, inspection, improvement) | Inspection plans and results |
| SAP S/4HANA | Freight and transportation (planning, carrier booking, execution, charges, settlement) | Move goods and pay carriers |
| SAP S/4HANA | Warehouse management (inbound, internal, production, outbound) | Bin-level stock movements |
| SAP S/4HANA | Order promising, batch, serial and handling-unit management | Availability checks and traceability |
| SAP S/4HANA | Engineering change, BOM and configuration lifecycle | Product structure changes |
| SAP S/4HANA | Asset management and maintenance (planning, execution, faults, costing) | Maintain physical assets |
| SAP S/4HANA | Sales (price calculation, quotation, contract, order, rebate, incentive and commission, billing, claims, returns) | Quote-to-bill |
| SAP S/4HANA | Procurement (purchase orders, contracts, scheduling agreements, supplier performance, invoices, rebates) | Requisition-to-pay |
| SAP S/4HANA | Service (contract, order, execution, confirmation, billing preparation) | Deliver and bill services |

### 2.2 SAP SuccessFactors

Source: https://learning.sap.com/courses/explore-sap-successfactors-solutions (SAP's own course page naming the suite modules)

| Vendor | Module | Scope (own words) |
|---|---|---|
| SAP SuccessFactors | Employee Central | Employee data system of record |
| SAP SuccessFactors | Recruiting | Hiring pipeline |
| SAP SuccessFactors | Onboarding | New-starter journey |
| SAP SuccessFactors | Performance and Goals | Goals and reviews |
| SAP SuccessFactors | Career Development Planning | Career paths for staff |
| SAP SuccessFactors | Learning | Course catalogue and learning records |
| SAP SuccessFactors | Succession Management | Successor planning for roles |
| SAP SuccessFactors | Compensation | Pay review cycles |
| SAP SuccessFactors | Reporting tools | Reports across the suite |

### 2.3 Oracle Fusion Cloud ERP and HCM

| Vendor | Module | Scope (own words) | Source |
|---|---|---|---|
| Oracle Fusion | Finance and Accounting | Core ledgers and accounting | https://www.oracle.com/erp/ |
| Oracle Fusion | Financial Management | Finance operations beyond the ledger (name only) | https://www.oracle.com/erp/ |
| Oracle Fusion | Project Management | Project planning and costing (name only) | https://www.oracle.com/erp/ |
| Oracle Fusion | Procurement | Buying and suppliers (name only) | https://www.oracle.com/erp/ |
| Oracle Fusion | Enterprise Performance Management | Planning and consolidation (name only) | https://www.oracle.com/erp/ |
| Oracle Fusion | Product Lifecycle Management | Product data and change (name only) | https://www.oracle.com/erp/ |
| Oracle Fusion | Supply Chain Planning | Demand and supply planning (name only) | https://www.oracle.com/erp/ |
| Oracle Fusion | Supply Chain Execution | Fulfilment execution (name only) | https://www.oracle.com/erp/ |
| Oracle Fusion | Order Management | Order capture to ship (name only) | https://www.oracle.com/erp/ |
| Oracle Fusion | Logistics | Shipping and transport (name only) | https://www.oracle.com/erp/ |
| Oracle Fusion | Human Resources Foundation | Core HR data (name only) | https://www.oracle.com/human-capital-management/ |
| Oracle Fusion | Talent Management | Talent processes (name only) | https://www.oracle.com/human-capital-management/ |
| Oracle Fusion | Workforce Management | Time, absence and scheduling (name only) | https://www.oracle.com/human-capital-management/ |
| Oracle Fusion | Payroll | Pay processing (name only) | https://www.oracle.com/human-capital-management/ |

### 2.4 NetSuite [excerpt]

| Vendor | Module | Scope (own words) | Source |
|---|---|---|---|
| NetSuite [excerpt] | Financial Management | Ledger, payables, receivables, consolidation, planning, billing | https://www.netsuite.com/portal/products/erp/financial-management.shtml |
| NetSuite [excerpt] | Inventory and Supply Chain (procurement, planning, WMS) | Stock, buying, warehouse picking | https://www.netsuite.com/portal/products/erp/supply-chain-management.shtml |
| NetSuite [excerpt] | CRM | Sales, service and marketing automation | https://www.netsuite.com/portal/products/erp.shtml |
| NetSuite [excerpt] | HR and payroll add-on | Records, performance, payroll | https://www.netsuite.com/portal/products/erp.shtml |
| NetSuite [excerpt] | OpenAir PSA | Projects, resources, time and expense | https://www.netsuite.com/portal/products/erp.shtml |
| NetSuite [excerpt] | SuiteCommerce and point of sale | Web store and in-store sales | https://www.netsuite.com/portal/products/erp.shtml |

### 2.5 Microsoft Dynamics 365

Source for all rows: https://dynamics.microsoft.com/en-us/ (the /products URL returned 404; this page returned 200)

| Vendor | Module | Scope (own words) |
|---|---|---|
| Dynamics 365 | Sales | Pipeline and selling |
| Dynamics 365 | Customer Insights | Customer data and journeys (name only) |
| Dynamics 365 | Customer Service | Case handling |
| Dynamics 365 | Contact Center | Voice and chat service desk |
| Dynamics 365 | Field Service | Engineer dispatch and visits |
| Dynamics 365 | Supply Chain Management | Operations and logistics (name only) |
| Dynamics 365 | Commerce | Retail and online selling (name only) |
| Dynamics 365 | Finance | Financial operations |
| Dynamics 365 | Project Operations | Project delivery and billing (name only) |
| Dynamics 365 | Human Resources | People administration (name only) |
| Dynamics 365 | Sustainability | Footprint reporting (name only) |
| Dynamics 365 | Business Central | All-in-one ERP for smaller firms |
| Dynamics 365 | Copilot and agents (sales, service, order agents) | AI helpers across apps |

### 2.6 Workday

Source for all rows: https://www.workday.com/en-us/products.html

| Vendor | Module | Scope (own words) |
|---|---|---|
| Workday | Human Resource Management (compensation, employee experience, global compliance, HR service delivery, organisational management, pay transparency, Skills Cloud, total benefits, workforce planning) | HR core with pay, skills, benefits and planning |
| Workday | Talent Management (recruiting, talent mobility, candidate experience, learning, onboarding, talent optimisation) | Hire, grow and move people |
| Workday | Workforce Management (absence, scheduling and labour optimisation, time and attendance) | Time, leave and rosters |
| Workday | Analytics and Reporting (augmented analytics, core reporting, payroll reporting) | Reports over HR and finance data |
| Workday | Employee Voice (engagement, retention, leadership development) | Staff feedback and retention |
| Workday | Vendor Management System (extended workforce, statements of work, worker profiles) | Contingent labour |
| Workday | Financial Management (accounting, close and consolidate, audit and internal controls, financial planning, grants, projects, revenue management, services CPQ) | Finance suite |
| Workday | Spend Management (inventory, procure-to-pay, strategic sourcing, supplier management, travel and expenses) | Source-to-pay |
| Workday | Payroll (employee self-service, global payroll, payroll management) | Pay processing |
| Workday | Planning (Adaptive: financial, operational, workforce) | Plan and model |
| Workday | Legal (contract intelligence, contract lifecycle management) | Contracts |
| Workday | Student (admissions, advising, financial aid, records, student financials) | Higher education |
| Workday | Operations (frontline workforce, professional services automation, government cloud, healthcare supply chain) | Sector add-ons |
| Workday | Midsize Business packages (Finance, HR and Payroll) | Smaller bundles |
| Workday | Agents and platform (Sana agents, agent and app builder, Data Cloud, developer platform) | AI agents and build tools |

### 2.7 Odoo

Source for all rows: https://www.odoo.com/page/all-apps (scope taken from the page's one-line tagline per app, reworded)

| Vendor | Module | Scope (own words) |
|---|---|---|
| Odoo | Finance: Accounting, Invoicing, Expenses, Documents, Spreadsheets, Sign, ESG | Financial and analytic accounting, invoices and payments, staff expenses, file store, shared sheets, e-signature, sustainability metrics |
| Odoo | Sales: CRM, Sales, Subscriptions, POS Shop, POS Restaurant, Rental | Leads, quotes to invoices, recurring billing, shop and restaurant tills, rental contracts and returns |
| Odoo | Websites: Website Builder, eCommerce, Events, Blog, eLearning, Forum, Live Chat | Site builder, online shop, event tickets, posts, courses, Q and A board, visitor chat |
| Odoo | Supply chain: Inventory, Manufacturing, Maintenance, PLM, Quality, Purchase | Stock and logistics, orders and BOMs, equipment requests, product lifecycle, quality control, purchase orders and tenders |
| Odoo | Human resources: Employees, Payroll, Recruitment, Time Off, Appraisals, Referral, Fleet | Employee data, payslips and employer cost, hiring pipeline, leave allocation, reviews, job referrals, company cars |
| Odoo | Marketing: Social Marketing, Email Marketing, SMS Marketing, Marketing Automation, WhatsApp, Surveys | Campaigns across channels and surveys |
| Odoo | Services: Project, Timesheets, Planning, Appointments, Helpdesk | Project plans, time tracking, staff schedules, booking, ticketing |
| Odoo | Productivity: Discuss, Approvals, IoT, Phone, Knowledge, AI | Chat, approval requests, device bridge, calls, knowledge library, AI agents |
| Odoo | Studio | Build and customise apps without code |

### 2.8 Zoho One

Source for all rows: https://www.zoho.com/one/ (app names from the page; scope lines are inferred from each category heading, so treat them as `name only` level)

| Vendor | Module | Scope (own words) |
|---|---|---|
| Zoho One | Sales: CRM, Bigin, Bookings, SalesIQ | Customer records and pipelines, light CRM, appointment pages, site visitor chat |
| Zoho One | Marketing: Marketing Automation, Campaigns, Forms, Social, Thrive | Automated mailing, forms and social posting |
| Zoho One | Service: Desk, Assist, Lens | Ticketing and remote support |
| Zoho One | Finance: Books, Invoice, Expense, Checkout, Billing, Payroll | Accounting, invoices, expense claims, payment pages, recurring billing, payroll |
| Zoho One | HR: People, Recruit | HR records, time and attendance, hiring |
| Zoho One | Operations: Projects, Sprints, Inventory | Project and sprint tracking, orders and stock |
| Zoho One | Web: Sites, Commerce, PageSense | Website, online shop, visitor behaviour |
| Zoho One | Communication: Cliq, Mail | Team chat and mail |
| Zoho One | Collaboration: Connect, TeamInbox, Notebook, Sheet, Vani | Social intranet, shared inbox, notes, spreadsheets |
| Zoho One | Content: WorkDrive, Writer, Show, Learn | Files, documents, slides, training |

### 2.9 Sage [excerpt]

| Vendor | Module | Scope (own words) | Source |
|---|---|---|---|
| Sage [excerpt] | Sage Intacct | Cloud financial management for mid-sized firms | https://www.sage.com/en-gb/erp/ |
| Sage [excerpt] | Sage X3 | ERP for manufacturing and distribution | https://www.sage.com/en-gb/erp/ |
| Sage [excerpt] | Sage 200 | Mid-market ERP for sales, accounts and operations (UK and Ireland focus) | https://www.sage.com/en-ae/products/ |
| Sage [excerpt] | Sage 50 | Accounting line (US and Canadian editions) | https://www.sage.com/en-ae/products/ |
| Sage [excerpt] | Sage People | Cloud HR and people management | https://www.sage.com/en-ae/products/ |

### 2.10 Infor

Source for all rows: https://www.infor.com/products (A to Z list; most entries are names only, grouped here)

| Vendor | Module | Scope (own words) |
|---|---|---|
| Infor | Financials and Supply Management; Enterprise Performance Management; Governance, Risk and Compliance | Finance core, planning, risk (name only) |
| Infor | Expense Management; Procure-to-Pay Automation; Supplier Management; Complete Billing System | Spend, buying and billing (name only) |
| Infor | CloudSuite and ERP editions (Distribution, Industrial, Automotive, Chemicals, Fashion, Food and Beverage, Healthcare, Equipment, Aerospace and Defense, Public Sector); LN, M3, SyteLine, VISUAL, XA, LX, System21, SunSystems, Fourth Shift, F9 | Industry ERP editions and legacy lines, collapsed to one row |
| Infor | Manufacturing Execution System; Production Scheduling; PLM for Discrete, Process, Fashion | Shop floor and product data (name only) |
| Infor | Warehouse Management System; Transportation Management System; Logistics Management; Supply Chain Visibility, Traceability, Control Tower, Finance, Sustainability | Warehouse, transport and supply chain tools (name only) |
| Infor | Integrated Business Planning (S&OP); Demand Forecasting; Supply Planning; Strategic Pricing Management; Configure Price Quote | Planning and pricing (name only) |
| Infor | Customer Relationship Management; Omni-Channel Campaign Management; Marketing Resource Management; Rhythm for Commerce; Point-of-Sale; Trade Promotion Management | Customer-facing tools (name only) |
| Infor | Professional Services Automation; Construction Management and Accounting; Property Management; Hotel Property Management; Hotel Revenue Management; SmartSeries Restaurant Management; Table Reservations; Sales and Catering | Service and sector tools (name only) |
| Infor | HR Benefits and Compensation; HR Case Management; HR Service Delivery; Learning Management System; Payroll Management; Talent Science; Workforce Scheduling; Workforce Time and Attendance | HR tools (name only) |
| Infor | Process Mining; Process Intelligence; Robotic Process Automation; Intelligent Open Network (ION); Data Lake; Data Fabric; Birst Cloud Analytics; AI Agents | Integration, analytics and automation (name only) |

### 2.11 Epicor [excerpt]

| Vendor | Module | Scope (own words) | Source |
|---|---|---|---|
| Epicor [excerpt] | Kinetic | ERP for discrete, make-to-order manufacturers | https://www.epicor.com/en/products/enterprise-resource-planning-erp/epicor-kinetic/ |
| Epicor [excerpt] | Prophet 21 | ERP for distributors | https://www.epicor.com/en-us/sp/innovation-moves-to-the-cloud/ (search result for the Epicor page) |
| Epicor [excerpt] | BisTrack | ERP for building supply merchants | same as above |
| Epicor [excerpt] | Eclipse | ERP for plumbing, electrical and industrial supply distribution | same as above |
| Epicor [excerpt] | Commerce Connect and Payment Exchange | Digital commerce and payment handling | https://www.epicor.com/en-us/products/digital-commerce/payments/payment-exchange/ |
| Epicor [excerpt] | Inventory Planning and Optimisation | Stock level optimisation | https://www.epicor.com/en-us/products/supply-chain-management-scm/epicor-inventory-platform/ptw-inventory-optimization/ |

### 2.12 Salesforce

Source for all rows: https://www.salesforce.com/products/

| Vendor | Module | Scope (own words) |
|---|---|---|
| Salesforce | Sales: Sales Force Automation, Sales Performance Management, Partner Cloud, Revenue Lifecycle Management, CPQ | Selling, quotas and commission, partner selling, pricing and quote-to-revenue |
| Salesforce | Service: Customer Service Management, Field Service and Operations, Contact Center, IT Service, HR Service, Service Analytics | Cases, field visits, contact centre, internal IT and HR requests |
| Salesforce | Marketing: B2C and B2B Marketing, Unified Customer Data (CDP), Content Management System, Personalisation, Customer Loyalty, Marketing Analytics | Campaigns, customer data and loyalty |
| Salesforce | Commerce: B2C and B2B Commerce, Order Management, Payments, Point of Sale | Online and in-store selling and orders |
| Salesforce | Analytics: Tableau, CRM Analytics | Dashboards and analysis |
| Salesforce | Slack | Team messaging |
| Salesforce | Data 360; Platform (MuleSoft, Flow Automation, Heroku, Informatica) | Data unification, integration, automation, app hosting |
| Salesforce | Net Zero Cloud | Emissions tracking |
| Salesforce | Industry clouds (Automotive, Communications, Construction and Real Estate, Consumer Goods, Education, Energy and Utilities, Financial Services, Health, Life Sciences, Manufacturing) | Sector editions, collapsed to one row |
| Salesforce | Small Business suites; Agentforce | Starter bundles; AI agents |

### 2.13 ADP

Source for all rows: https://www.adp.com/what-we-offer/products.aspx (US-centred offer; see section 3 for what drops out)

| Vendor | Module | Scope (own words) |
|---|---|---|
| ADP | RUN, Workforce Now, Lyric HCM | Payroll and HR suites by company size |
| ADP | Payroll; Time and Attendance; Talent; Benefits and Insurance | Pay, time, hiring and development, benefits administration |
| ADP | Compliance Services | Help with employer obligations (name only) |
| ADP | Global Payroll | Multi-country payroll |
| ADP | TotalSource and HR outsourcing (PEO) | Outsourced HR administration |

### 2.14 UKG [excerpt]

| Vendor | Module | Scope (own words) | Source |
|---|---|---|---|
| UKG [excerpt] | UKG Pro | Enterprise HR, payroll, talent and workforce management | https://www.ukg.com/products/ukg-pro |
| UKG [excerpt] | UKG Ready | HR, payroll, talent, time and scheduling for small and mid-size employers (payroll aimed at US and Canada) | https://www.ukg.com/learn/article-library/executive-leaders/hr-software-guide-ukg-pro-or-ukg-ready-which-right-you |
| UKG [excerpt] | UKG Global Payroll | Multi-country payroll | https://www.ukg.com/products/ukg-pro |

### 2.15 Bayzat (UAE-regional)

Source for all rows: https://www.bayzat.com/

| Vendor | Module | Scope (own words) |
|---|---|---|
| Bayzat | Core HR: leave management, attendance, shift scheduling, employee records, onboarding and offboarding, employee self-service | Day-to-day HR administration |
| Bayzat | Talent: hiring (ATS), performance management, surveys | Recruit and review |
| Bayzat | Payroll: payroll processing (page mentions WPS support) | Monthly pay run and bank file |
| Bayzat | Finance: accounts payable, work expenses, corporate cards, cross-border payments | Supplier bills, claims, cards, foreign payouts |
| Bayzat | Insurance benefits: group health, individual health, motor | Insurance placed through the platform |
| Bayzat | Studio: apps, workflows, integrations, task manager, service desk | No-code workflows and requests |
| Bayzat | AI: knowledge hub, AI reporting, AI assistant | Search, reports and answers |
| Bayzat | Apps: learning management, tax calculator, leave salary, timesheet billing, organisation chart, events | Add-on mini apps |

### 2.16 Focus Softnet (regionally active vendor)

Source for all rows: https://www.focussoftnet.com/

| Vendor | Module | Scope (own words) |
|---|---|---|
| Focus Softnet | ERP modules: Financials and Accounting, Fixed Assets, Inventory, Trading and Distribution, Supply Chain, Warehouse, Manufacturing, Quality Control, Project Costing, Contract Management, Equipment Servicing, Point of Sale, Customer Management, Business Intelligence | Full back-office ERP |
| Focus Softnet | CRM modules: Marketing, Sales, Services, Business Process Management | Customer pipeline and service workflow |
| Focus Softnet | HCM modules: Workforce, Recruitment and Onboarding, Shift and Attendance, Leave and Loans, Payroll, Movement and Allocations, Performance Appraisals, Training and Development, HR Forms, ESS Portal, Statutory, Reports and BI | HR and payroll suite |
| Focus Softnet | Product lines: Focus X, WMS, MRP, POS, e-RMS (restaurant), REMS (real estate), AUTO (dealership), CAFM (facilities), EDU (education) | Separate products for stock, shop floor, tills and sectors |

## 3. Deduplicated module families and UAE fit

Vendor count is the number of the 14 vendors that name the capability (floor value; see section 1). Vendor key: SAP, ORA (Oracle including NetSuite), MS, WD, ODO, ZOH, SAG, INF, EPI, SFD, ADP, UKG, BAY, FOC.

"Applies in UAE" means the capability is something a UAE business uses. It is not a statement that any rule is met. Where UAE rule values matter, they stay with the owner's confirmed sources.

### 3.1 Finance

| ID | Family | Vendors (n) | Applies in UAE |
|---|---|---|---|
| FIN-01 | General ledger, close and financial reporting | SAP ORA MS WD ODO ZOH SAG INF FOC (9) | yes: every company keeps books |
| FIN-02 | Payables and supplier payments | SAP ORA MS WD ODO ZOH INF BAY FOC (9) | yes |
| FIN-03 | Receivables, invoicing, collections, credit | SAP ORA MS ODO ZOH INF FOC (7) | yes |
| FIN-04 | Fixed assets and lease accounting | SAP FOC (2) | yes |
| FIN-05 | Bank, cash and treasury | SAP (1) | yes |
| FIN-06 | Budgeting, planning, consolidation | ORA WD INF (3) | yes |
| FIN-07 | Tax returns and e-invoicing | SAP (1) | partly: VAT and corporate tax exist in the UAE; India GST and US sales tax rows are dropped |
| FIN-08 | Expenses and travel | WD ODO ZOH INF BAY (5) | yes |
| FIN-09 | Subscriptions, recurring billing, revenue recognition, rental | SAP WD ODO ZOH SFD INF (6) | yes |
| FIN-10 | Grants, fund and budgetary accounting | SAP WD INF (3) | partly: government and semi-government buyers only |
| FIN-11 | Audit, risk and internal controls | SAP WD INF (3) | yes |
| FIN-12 | Payments, corporate cards, cross-border payouts | ZOH SFD EPI BAY (4) | yes |
| FIN-13 | Sustainability and ESG reporting | MS ODO SFD INF (4) | partly: demand is led by large and listed firms |

### 3.2 Procurement, supply chain, manufacturing

| ID | Family | Vendors (n) | Applies in UAE |
|---|---|---|---|
| PRC-01 | Procurement and supplier management | SAP ORA WD ODO INF (5) | yes |
| PRC-02 | Contract lifecycle management | SAP WD FOC (3) | yes |
| INV-01 | Inventory and stock | SAP ORA WD ODO ZOH FOC (6) | yes |
| INV-02 | Warehouse management | SAP ORA INF FOC (4) | yes |
| INV-03 | Transport, freight, logistics | SAP ORA INF (3) | yes: trading and logistics are large local sectors |
| INV-04 | Supply chain planning and forecasting | ORA INF EPI (3) | yes |
| INV-05 | Order management and fulfilment | SAP ORA ODO SFD (4) | yes |
| MFG-01 | Manufacturing (BOM, MRP, shop floor) | SAP ORA ODO SAG INF EPI FOC (7) | yes |
| MFG-02 | Quality management | SAP ODO FOC (3) | yes |
| MFG-03 | Product lifecycle and engineering change | SAP ORA ODO INF (4) | yes |
| MFG-04 | Maintenance, equipment and fleet | SAP ODO FOC (3) | yes |
| VRT-04 | Trading and distribution (wholesale) | SAG INF EPI FOC (4) | yes |

### 3.3 Sales, marketing, service, commerce

| ID | Family | Vendors (n) | Applies in UAE |
|---|---|---|---|
| CRM-01 | CRM and sales force automation | ORA MS ODO ZOH INF SFD FOC (7) | yes |
| CRM-02 | Pricing, quoting and CPQ | SAP WD ODO INF SFD (5) | yes |
| CRM-03 | Marketing automation and campaigns | ORA MS ODO ZOH INF SFD FOC (7) | yes |
| CRM-04 | Customer service, helpdesk, contact centre | ORA MS ODO ZOH SFD FOC (6) | yes |
| CRM-05 | Field service and service operations | SAP MS INF SFD FOC (5) | yes |
| CRM-06 | Commerce and online selling | ORA MS ODO ZOH INF EPI SFD (7) | yes |
| CRM-07 | Point of sale | ORA ODO INF SFD FOC (5) | yes |
| CRM-08 | Customer data platform and customer analytics | MS SFD (2) | yes |
| CRM-09 | Appointments and booking | ODO ZOH (2) | yes |
| CRM-10 | Partner, channel and commission management | SAP INF SFD (3) | yes |

### 3.4 Projects and services

| ID | Family | Vendors (n) | Applies in UAE |
|---|---|---|---|
| PRJ-01 | Project management, timesheets, professional services | SAP ORA MS WD ODO ZOH INF BAY FOC (9) | yes |

### 3.5 People and payroll

| ID | Family | Vendors (n) | Applies in UAE |
|---|---|---|---|
| HR-01 | Core HR, records, organisation | SAP ORA MS WD ODO ZOH SAG ADP UKG BAY FOC (11) | yes |
| HR-02 | Recruiting and applicant tracking | SAP ORA WD ODO ZOH ADP UKG BAY FOC (9) | yes |
| HR-03 | Onboarding and offboarding | SAP WD BAY FOC (4) | yes |
| HR-04 | Time and attendance | ORA WD INF ADP UKG BAY FOC (7) | yes |
| HR-05 | Leave and absence | WD ODO BAY FOC (4) | yes |
| HR-06 | Shift scheduling and workforce management | ORA WD ODO INF UKG BAY FOC (7) | yes |
| HR-07 | Payroll | ORA WD ODO ZOH INF ADP UKG BAY FOC (9) | yes for UAE pay rules; US and Canada payroll tax and PEO rows are dropped |
| HR-08 | Benefits administration | WD INF ADP BAY (4) | partly: employer benefits and health insurance matter; US-style enrolment is dropped and owner-excluded |
| HR-09 | Compensation management | SAP WD INF (3) | yes |
| HR-10 | Performance and goals | SAP ODO ZOH BAY FOC (5) | yes |
| HR-11 | Learning management | SAP WD ODO ZOH INF BAY FOC (7) | yes |
| HR-12 | Career, succession, skills, mobility | SAP WD INF (3) | yes |
| HR-13 | Engagement and surveys | WD ODO BAY (3) | yes |
| HR-14 | HR service delivery and help desk | WD INF SFD BAY (4) | yes |
| HR-15 | Workforce planning and people analytics | WD UKG (2) | yes |
| HR-16 | Contingent workforce management | WD (1) | yes |
| HR-17 | Employee self-service and mobile | WD BAY FOC (3) | yes |
| HR-18 | Statutory and country rule packs | WD ADP BAY FOC (4) | partly: only UAE content is relevant; other countries dropped |
| HR-19 | Leave salary and employee loans | BAY FOC (2) | yes |
| HR-20 | Group health and motor insurance placement | BAY (1) | yes in the market, but owner-excluded (insurance brokerage, 24cw) |

Dropped as not applicable to the UAE: PEO and co-employment (ADP TotalSource), US and Canada payroll tax filing (ADP RUN, UKG Ready, Sage 50), India GST statutory content, Workday Pay Transparency (jurisdiction-specific, not assessed), Workday Government Cloud (US public sector), Sage 200 UK and Ireland editions.

### 3.6 Platform and verticals

| ID | Family | Vendors (n) | Applies in UAE |
|---|---|---|---|
| PLT-01 | Documents and e-signature | ODO ZOH (2) | yes |
| PLT-02 | Collaboration, chat, intranet, knowledge | WD ODO ZOH SFD BAY (5) | yes |
| PLT-03 | Reporting, BI and analytics | SAP WD ODO INF SFD BAY FOC (7) | yes |
| PLT-04 | Workflow, approvals, forms | ODO ZOH SFD BAY FOC (5) | yes |
| PLT-05 | Low-code studio and app builder | WD ODO ZOH SFD BAY (5) | yes |
| PLT-06 | Integration and data platform | WD INF SFD BAY (4) | yes |
| PLT-07 | AI assistants and agents | ORA MS WD ODO INF SFD BAY (7) | yes |
| PLT-08 | Process mining and robotic process automation | INF SFD (2) | yes |
| PLT-09 | Websites, content, events, community | ODO ZOH SFD BAY (4) | yes |
| PLT-10 | Device and IoT bridge | ODO (1) | yes, niche |
| VRT-01 | Property and facilities management | INF SFD FOC (3) | yes |
| VRT-02 | Hospitality and restaurant management | ODO INF FOC (3) | yes |
| VRT-03 | Student and education systems | WD SFD FOC (3) | partly: education operators only |
| VRT-05 | Construction and engineering services | ODO INF FOC (3) | yes |

## 4. Map to MubinFlow baseline

Status words:
- HAVE-WIRED: web screens plus a matching server area (baseline BUILT-WIRED).
- DEMO-ONLY: built against demo data, no server area of its own (baseline BUILT-DEMO). Counts as partly built, not as a finished module.
- PARTLY: built, but a named part is a port with a Demo channel or unconfirmed rule values, or only a slice of the family exists.
- PLANNED: named in the LEDGER 24eb master plan, not in the tree.
- NO: not in the tree and not named in the plan.
- EXCLUDED: owner ruling.

Evidence is the baseline file `mubinflow-baseline.md` sections 2 to 7 (module ids, nav areas, packages, section 7 planned list).

| ID | Status | Baseline evidence |
|---|---|---|
| FIN-01 | HAVE-WIRED | `ledger` (wired), `books`, `gexport` (demo) |
| FIN-02 | HAVE-WIRED | `payables` (wired): bills, credit notes, payment file |
| FIN-03 | DEMO-ONLY | `sales` invoicing and receivables (demo); no collections or credit control seen |
| FIN-04 | DEMO-ONLY | `assets` fixed assets and depreciation; no lease accounting |
| FIN-05 | PARTLY | `recon` (demo), `bankfeed` and `bankchan` (port, Demo channel); no treasury or cash forecast |
| FIN-06 | DEMO-ONLY | `budgets`; nav `planning` (cost and budget, payroll forecast); `entities` multi-entity (demo); no consolidation |
| FIN-07 | PARTLY | `taxreturns` (demo worksheets), `einvoice` (partly; accredited exchange pending) |
| FIN-08 | HAVE-WIRED | `exppolicy` (wired), nav `pay` expense claims, `airticket` (demo) |
| FIN-09 | NO | Only project and timesheet billing (`billing`, demo); no recurring billing, revenue recognition or rental |
| FIN-10 | NO | Nothing seen |
| FIN-11 | PARTLY | `audit` (wired) and nav `audit-room` (auditor access, inspection pack), `security-review`; no risk or controls register |
| FIN-12 | NO | `bankchan` covers salary payment only (Demo channel); no cards or cross-border payouts |
| FIN-13 | NO | Nothing seen |
| PRC-01 | DEMO-ONLY | `purchase`: requisitions, quotes, orders, receipts, three-way match; no sourcing or supplier scoring |
| PRC-02 | NO | Letters and documents exist, no contract lifecycle |
| INV-01 | DEMO-ONLY | `stock`: items, valuation, movements |
| INV-02 | PLANNED | Master plan: shipping and logistics |
| INV-03 | PLANNED | Master plan: shipping and logistics |
| INV-04 | NO | Nothing seen |
| INV-05 | PARTLY | `crm` quotations plus `sales` invoicing; no sales orders or delivery |
| MFG-01 | PLANNED | Master plan: manufacturing |
| MFG-02 | NO | Nothing seen (may fall under manufacturing plan, not stated) |
| MFG-03 | NO | Nothing seen |
| MFG-04 | PARTLY | `fleet` (cars, fines, reminders), `it` equipment records; no maintenance work orders |
| VRT-04 | DEMO-ONLY | `stock`, `purchase`, `sales` together (demo) |
| CRM-01 | HAVE-WIRED | `crm` (wired): leads to opportunities, quotations, 4 industry templates |
| CRM-02 | PARTLY | `crm` quotations; no price lists or configure-price-quote |
| CRM-03 | PLANNED | Master plan: marketing beyond insights; `insights` is partly (Demo data) |
| CRM-04 | PLANNED | Master plan: service. Internal HR help desk and IT requests exist (nav `requests`, `it`) but no customer service |
| CRM-05 | PLANNED | Master plan: service |
| CRM-06 | NO | Nothing seen |
| CRM-07 | NO | Nothing seen |
| CRM-08 | NO | Nothing seen |
| CRM-09 | DEMO-ONLY | `meetings` scheduler, `calsync` (wired); internal meetings, not customer booking pages |
| CRM-10 | DEMO-ONLY | `commissions` (insurer profile, demo), nav `pay-variable` sales commission |
| PRJ-01 | PARTLY | `billing` (demo), `tasks` (wired), `okr`; master plan lists projects beyond billing as planned |
| HR-01 | HAVE-WIRED | `people` (wired), `peopleterms`, `emirati`, nav `people-org` |
| HR-02 | HAVE-WIRED | `recruiting`, `postings` (wired) |
| HR-03 | HAVE-WIRED | `resign` (wired), `exitdocs`, `bulkexit`, `resume` (demo), nav `sweep-people` new employee |
| HR-04 | HAVE-WIRED | `clock` (wired); `devices` partly (live readers pending) |
| HR-05 | HAVE-WIRED | `absence`, `timeoff`, `time` (wired); `partleave`, `compoff` (demo) |
| HR-06 | DEMO-ONLY | `shifts`, `staffing`, `dayrules` (demo) |
| HR-07 | HAVE-WIRED | `payrun`, `pay`, `attpay` (wired); packages `engine`, `wps`; pension and DEWS shown as sourced values only |
| HR-08 | PARTLY | nav `people-safety` (health insurance, ILOE insurance), `airticket`; US-style enrolment owner-excluded |
| HR-09 | DEMO-ONLY | `benchmarks`, nav `planning` compensation planning, `intel-pay` compensation slider |
| HR-10 | HAVE-WIRED | `okr` (wired), `review360` (demo), nav `appraisals` |
| HR-11 | DEMO-ONLY | `learning`: catalogue, paths, certificates |
| HR-12 | PARTLY | nav `people-talent` skills, `intel-ops` skills and gigs, `review360` nine-box; no succession plans |
| HR-13 | DEMO-ONLY | `engage`: anonymous surveys and recognition |
| HR-14 | HAVE-WIRED | `asks` (wired), nav `requests` HR help desk |
| HR-15 | DEMO-ONLY | nav `planning` workforce planning, `intel-workforce`, `reports` |
| HR-16 | DEMO-ONLY | `peopleterms` contingent staff, `tempstaff`, `labour` |
| HR-17 | PARTLY | `me` self-service (demo); `apps/mobile` built, store release coming later |
| HR-18 | PARTLY | `emirati` (wired), `pension` (partly), `wps` package; rule values not yet confirmed for some items |
| HR-19 | DEMO-ONLY | `leaveadv`, `loanask` |
| HR-20 | EXCLUDED | Insurance brokerage excluded by owner (24cw) |
| PLT-01 | HAVE-WIRED | `docs`, `mailmerge` (wired), nav `esign`, `verify` |
| PLT-02 | HAVE-WIRED | `messages` (wired), `intranet` (demo), `meetings`, nav `policies` |
| PLT-03 | DEMO-ONLY | `reports`, `schedule`, `intel`; BI feed in `api` |
| PLT-04 | HAVE-WIRED | `asks` (wired), `workflow` builder (demo, off by default) |
| PLT-05 | PARTLY | Workflow builder and request templates only; no app or form builder |
| PLT-06 | PARTLY | `connectors` (partly), `dataimport`, `api` keys and webhooks, `mcp` package (partly) |
| PLT-07 | PARTLY | `assist` (demo), `ai` package (Demo model) |
| PLT-08 | NO | Nothing seen |
| PLT-09 | NO | Public careers page in `postings` only; no site builder, events or forum |
| PLT-10 | NO | `devices` registry is attendance only |
| VRT-01 | NO | Nothing seen |
| VRT-02 | NO | Nothing seen |
| VRT-03 | NO | Nothing seen |
| VRT-05 | PARTLY | `labour` site crews and trades (demo) |

## 5. GAP LIST

Families MubinFlow does not have (status NO or PLANNED), ordered by how many of the 14 vendors name them. Tie-break: PLANNED first, then UAE `yes` before `partly`, then core operations before sector products (my judgement). EXCLUDED families are listed after the ranking and are not gaps. Counts are floors (NetSuite, Sage, Epicor and UKG are excerpt-only; see section 1).

| Rank | Family | Vendors (n) | Status | UAE | Vendors naming it |
|---|---|---|---|---|---|
| 1 | MFG-01 Manufacturing (BOM, MRP, shop floor) | 7 | PLANNED | yes | SAP ORA ODO SAG INF EPI FOC |
| 2 | CRM-03 Marketing automation and campaigns | 7 | PLANNED | yes | ORA MS ODO ZOH INF SFD FOC |
| 3 | CRM-06 Commerce and online selling | 7 | NO | yes | ORA MS ODO ZOH INF EPI SFD |
| 4 | CRM-04 Customer service, helpdesk, contact centre | 6 | PLANNED | yes | ORA MS ODO ZOH SFD FOC |
| 5 | FIN-09 Subscriptions, recurring billing, revenue recognition, rental | 6 | NO | yes | SAP WD ODO ZOH SFD INF |
| 6 | CRM-05 Field service and service operations | 5 | PLANNED | yes | SAP MS INF SFD FOC |
| 7 | CRM-07 Point of sale | 5 | NO | yes | ORA ODO INF SFD FOC |
| 8 | INV-02 Warehouse management | 4 | PLANNED | yes | SAP ORA INF FOC |
| 9 | FIN-12 Payments, corporate cards, cross-border payouts | 4 | NO | yes | ZOH SFD EPI BAY |
| 10 | MFG-03 Product lifecycle and engineering change | 4 | NO | yes | SAP ORA ODO INF |
| 11 | PLT-09 Websites, content, events, community | 4 | NO | yes | ODO ZOH SFD BAY |
| 12 | FIN-13 Sustainability and ESG reporting | 4 | NO | partly | MS ODO SFD INF |
| 13 | INV-03 Transport, freight, logistics | 3 | PLANNED | yes | SAP ORA INF |
| 14 | PRC-02 Contract lifecycle management | 3 | NO | yes | SAP WD FOC |
| 15 | MFG-02 Quality management | 3 | NO | yes | SAP ODO FOC |
| 16 | INV-04 Supply chain planning and forecasting | 3 | NO | yes | ORA INF EPI |
| 17 | VRT-01 Property and facilities management | 3 | NO | yes | INF SFD FOC |
| 18 | VRT-02 Hospitality and restaurant management | 3 | NO | yes | ODO INF FOC |
| 19 | FIN-10 Grants, fund and budgetary accounting | 3 | NO | partly | SAP WD INF |
| 20 | VRT-03 Student and education systems | 3 | NO | partly | WD SFD FOC |
| 21 | CRM-08 Customer data platform and analytics | 2 | NO | yes | MS SFD |
| 22 | PLT-08 Process mining and robotic process automation | 2 | NO | yes | INF SFD |
| 23 | PLT-10 Device and IoT bridge | 1 | NO | yes | ODO |

Not gaps but thin (family exists, depth is demo-only or partly), worth a separate depth review in this order of vendor count: PRJ-01 projects and professional services (9 vendors, partly), FIN-01 to FIN-03 finance depth (collections and credit absent), INV-01 stock (6), PLT-07 AI (7), PLT-03 reporting (7), HR-06 shift scheduling (7), HR-11 learning (7), CRM-02 quoting and pricing (5), PLT-05 low-code studio (5), PRC-01 procurement depth (5).

Excluded by owner, not counted as gaps: HR-20 insurance placement (24cw); US-style benefits enrolment inside HR-08 (24db).

Reading notes for the gap list:
- Ranks 1 to 8, 13 are already inside the LEDGER 24eb master plan (manufacturing, marketing, service, shipping and logistics), so the list mostly confirms the plan order by vendor frequency.
- Commerce (rank 3), subscriptions and recurring billing (rank 5) and point of sale (rank 7) are widely shipped but not named in the plan; they are the strongest unplanned gaps.
- Four vendors were excerpt-only, so frequencies for supply-chain and finance families are most likely understated, not overstated.
