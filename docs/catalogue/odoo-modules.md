# Odoo module catalogue

Sources: https://www.odoo.com/page/all-apps (official app list and categories, 49 apps), https://www.odoo.com/app/<slug> (per-app pages), https://www.odoo.com/page/editions (edition table), https://www.odoo.com/pricing (plans).
Feature text is paraphrased. Pages spot-checked live for features: accounting, ESG, AI, appointments, inventory; the rest are summarised from general product knowledge plus the all-apps taglines.

## Caveats
- Odoo's own pages do not state the edition per app in text. The editions table (page/editions) shows its Community/Enterprise ticks as images, which scraped empty. The Community/Enterprise column below is therefore a best estimate (Odoo blog + Odoo forum thread https://www.odoo.com/forum/help-1/list-of-community-edition-apps-free-189585 + general knowledge, current as of Odoo 17/18) and should be verified against the editions page in a browser.
- "Community (+ Ent extras)" means a basic version is open source and extra features are Enterprise only.
- Odoo's public all-apps page lists 49 apps. The 12 rows marked [x] come from the editions table, docs or forum, not the all-apps page. Odoo does not publish 80-100 apps on these pages; the larger figure comes only from counting technical sub-modules, which I did not enumerate.
- Pricing: One App Free plan (any one app, unlimited users), Standard (all apps, Odoo Online), Custom (all apps, adds Studio, multi-company, external API, on-premise or Odoo.sh).

## Websites
| App | Edition | URL | Key features |
|---|---|---|---|
| Website | Community (+ Ent extras) | https://www.odoo.com/app/website | Drag-and-drop page builder; reusable blocks and themes; multi-website and multi-language; SEO tools; visitor tracking; forms feeding CRM; cookie bar |
| eCommerce | Community | https://www.odoo.com/app/ecommerce | Online catalogue with variants; cart and checkout; many payment providers; delivery carriers; promotions and coupons; abandoned-cart emails; portal for orders |
| Blog | Community | https://www.odoo.com/app/blog | Multiple blogs; tags; author pages; comments; share buttons; SEO-friendly posts; edited with website builder |
| Forum | Community | https://www.odoo.com/app/forum | Q&A and FAQ board; karma and badges; moderation; tags; accepted answers; links to website |
| eLearning | Community | https://www.odoo.com/app/elearning | Courses of videos, docs, quizzes; progress tracking; certifications; paid or free courses; learner ranking; forum per course |
| Live Chat | Community | https://www.odoo.com/app/live-chat | Chat widget for site visitors; operator routing by channel; canned responses; chatbot rules; ratings; lead creation from chats |

## Sales
| App | Edition | URL | Key features |
|---|---|---|---|
| CRM | Community | https://www.odoo.com/app/crm | Kanban pipeline; lead scoring and assignment rules; activity scheduling; email and call logging; forecasting; lead enrichment |
| Sales | Community | https://www.odoo.com/app/sales | Quotations to orders to invoices; pricelists and discounts; online signature and payment; quotation templates; upsell/optional products; margin reporting |
| Point of Sale | Community | https://www.odoo.com/app/point-of-sale-shop | Touch UI for shops and restaurants; offline mode; table/floor plans; loyalty and gift cards; multiple payment terminals; real-time stock sync |
| Subscriptions | Enterprise | https://www.odoo.com/app/subscriptions | Recurring plans; automated renewals and invoicing; MRR/churn dashboards; upsell and close flows; customer portal; payment tokens |
| Rental | Enterprise | https://www.odoo.com/app/rental | Rental quotes with date ranges; pickup and return tracking; availability gantt; late fees; per-period pricing; signature at handover |
| Amazon Connector [x] | Enterprise | https://www.odoo.com/app/amazon-connector-features | Import Amazon orders; sync stock levels; ship from Odoo with tracking; multi-marketplace; FBA handling |

## Finance
| App | Edition | URL | Key features |
|---|---|---|---|
| Accounting | Enterprise (Invoicing is the Community part) | https://www.odoo.com/app/accounting | AI-assisted vendor bill capture; bank synchronisation and reconciliation; financial and analytic reports; budgets; e-invoicing; multi-currency; closing tools |
| Invoicing | Community | https://www.odoo.com/app/invoicing | Customer invoices and vendor bills; payment terms and follow-ups; online payments; credit notes; taxes and fiscal positions; PDF/email delivery |
| Expenses | Community (+ Ent OCR) | https://www.odoo.com/app/expenses | Expense reports; receipt capture; manager approval; re-invoicing to customers; reimbursement via payslip or vendor bill; mileage |
| Documents | Enterprise | https://www.odoo.com/app/documents | Central file store with folders and tags; inbox by email or upload; auto-actions into other apps; sharing links; OCR and workflows |
| Spreadsheets | Enterprise | https://www.odoo.com/app/spreadsheet | Online spreadsheets with live Odoo data; pivot tables and charts; dashboards; collaboration; templates |
| Sign | Enterprise | https://www.odoo.com/app/sign | Send PDFs for e-signature; reusable templates; signing order; audit trail; sign from Sales or HR flows |
| ESG | Enterprise | https://www.odoo.com/app/esg | Real-time sustainability data collection; certified emission factors; AI help assigning emissions; gender-pay gap metrics; double materiality assessment; stakeholder surveys |
| Consolidation [x] | Enterprise | https://www.odoo.com/documentation/latest/applications/finance/accounting.html | Merge multi-company accounts; currency translation; elimination entries; consolidated statements |
| Accounting localisation packs [x] | Community (basic) / Ent (reports) | https://www.odoo.com/documentation/latest/applications/finance/fiscal_localizations.html | Country chart of accounts; local taxes; statutory reports; country e-invoice formats; bank formats (SEPA etc.); payroll rules per country |

## Inventory & Manufacturing (Supply chain)
| App | Edition | URL | Key features |
|---|---|---|---|
| Inventory | Community | https://www.odoo.com/app/inventory | Multi-warehouse stock; routes (push/pull, dropship); lot/serial tracing; valuation; wave and batch picking; reordering rules |
| Barcode [x] | Enterprise | https://www.odoo.com/app/barcode | Scan-driven receipts, picks and transfers; mobile/handheld UI; product, lot and location scanning; fast operations |
| Manufacturing | Community (+ Ent shop floor) | https://www.odoo.com/app/manufacturing | Bills of materials and orders; work centres and routing; subcontracting; planning/gantt; shop floor tablet view; by-products |
| PLM | Enterprise | https://www.odoo.com/app/plm | Engineering change orders; BoM and document versioning; approvals before release; revision history |
| Purchase | Community | https://www.odoo.com/app/purchase | RFQs and purchase orders; vendor pricelists; agreements and tenders; 3-way bill matching; automatic reordering; vendor portal |
| Maintenance | Community | https://www.odoo.com/app/maintenance | Equipment register; preventive and corrective requests; calendar scheduling; MTBF/MTTR stats; kanban of requests |
| Quality | Enterprise | https://www.odoo.com/app/quality | Quality control points in operations; pass/fail and measure checks; alerts; worksheets; sampling; certificates |
| Repairs [x] | Community | https://www.odoo.com/documentation/latest/applications/inventory_and_mrp/repair.html | Repair orders; parts used from stock; quoting repairs; warranty handling; invoicing |

## Human Resources
| App | Edition | URL | Key features |
|---|---|---|---|
| Employees | Community | https://www.odoo.com/app/employees | Employee directory and org chart; departments and job positions; skills; contracts; private info access control; onboarding |
| Recruitment | Community | https://www.odoo.com/app/recruitment | Job pipelines; website job board; CV parsing and applicant tracking; interview scheduling; scorecards |
| Time Off | Community | https://www.odoo.com/app/time-off | Leave types and allocations; request and approval flow; accrual plans; team calendar; public holidays |
| Appraisals | Enterprise | https://www.odoo.com/app/appraisals | Periodic review cycles; goals; 360 feedback; self and manager assessment; skills update; templates |
| Payroll | Enterprise | https://www.odoo.com/app/payroll | Payslip generation from rules; salary structures per country; work-entry validation; payment batches; accounting entries |
| Referral | Enterprise | https://www.odoo.com/app/referrals | Share job offers; reward points for employees; gamified rewards; tracking referred candidates |
| Fleet | Community | https://www.odoo.com/app/fleet | Vehicle list; contracts and insurance; service logs; fuel and cost tracking; driver assignment; renewal alerts |
| Attendances [x] | Community | https://www.odoo.com/app/attendances | Check in/out by kiosk, badge or PIN; hours worked; overtime; presence reports |
| Lunch [x] | Community | https://www.odoo.com/documentation/latest/applications/hr/lunch.html | Daily meal ordering; vendor menus; employee balance; order dispatch to supplier |

## Marketing
| App | Edition | URL | Key features |
|---|---|---|---|
| Email Marketing | Community | https://www.odoo.com/app/email-marketing | Drag-and-drop email builder; mailing lists and segments; A/B testing; open/click stats; unsubscribe handling |
| SMS Marketing | Community | https://www.odoo.com/app/sms-marketing | Bulk SMS campaigns; credits-based sending; opt-out management; delivery tracking; link tracking |
| Marketing Automation | Enterprise | https://www.odoo.com/app/marketing-automation | Visual workflow builder; triggers by behaviour; timed email/SMS/server actions; segment filters; campaign stats |
| Social Marketing | Enterprise | https://www.odoo.com/app/social-marketing | Post scheduling to social networks; stream monitoring; push notifications; engagement stats; link UTM tracking |
| Events | Community | https://www.odoo.com/app/events | Publish events with ticket sales; registration; agenda and tracks; booth sales; badge printing; attendee emails |
| Survey | Community | https://www.odoo.com/app/surveys | Questionnaires and quizzes; scoring; live sessions; certifications; result analysis; public or invite-only |

## Services
| App | Edition | URL | Key features |
|---|---|---|---|
| Project | Community | https://www.odoo.com/app/project | Kanban and list tasks; stages; subtasks; milestones; customer portal sharing; gantt and dependencies (Ent); burndown |
| Timesheet | Community (+ Ent grid/timer) | https://www.odoo.com/app/timesheet | Log hours on tasks; timer; weekly grid; validation; billing time and materials; reminders |
| Helpdesk | Enterprise | https://www.odoo.com/app/helpdesk | Ticket pipeline; SLA policies; email/chat/web intake; auto-assignment; satisfaction ratings; refunds and returns |
| Planning | Enterprise | https://www.odoo.com/app/planning | Shift scheduling on a gantt; open shifts; employee availability; templates; publish and notify; plan by role |
| Appointments | Community (+ Ent extras) | https://www.odoo.com/app/appointments | Online booking pages; calendar sync; custom availability and buffers; resource or staff booking; links to leads; paid bookings |
| Field Service [x] | Enterprise | https://www.odoo.com/app/field-service | Task dispatch on map; worker mobile view; on-site worksheets; customer signature; billing from time and parts |

## Productivity
| App | Edition | URL | Key features |
|---|---|---|---|
| Discuss | Community | https://www.odoo.com/app/discuss | Team chat channels and direct messages; email gateway; mentions; video calls; chatter on every record |
| Approvals | Enterprise | https://www.odoo.com/app/approvals | Request types with approver chains; attachments; linked purchase or time-off requests; status tracking |
| Internet of Things | Enterprise | https://www.odoo.com/app/iot | IoT box connecting scales, printers, scanners, cameras; hardware in POS and manufacturing; device logs |
| Phone (VoIP) | Enterprise | https://www.odoo.com/app/voip | Softphone inside Odoo; click-to-call; call logs on records; voicemail; SIP provider support |
| Knowledge | Enterprise | https://www.odoo.com/app/knowledge | Wiki articles in a tree; templates; embed Odoo views; permissions; favourites; article links to records |
| AI | Enterprise | https://www.odoo.com/app/artificial-intelligence | Voice transcription; AI assistant in chatter; AI-generated fields; email and web-content drafting; live-chat agents |
| Contacts [x] | Community | https://www.odoo.com/documentation/latest/applications/essentials/contacts.html | Shared address book of people and companies; tags; hierarchy; shared by all apps |
| Calendar [x] | Community | https://www.odoo.com/documentation/latest/applications/productivity/calendar.html | Meetings with attendees; Google/Outlook sync; reminders; links to records |
| To-Do [x] | Community | https://www.odoo.com/page/editions | Personal task list; quick notes; convert to project tasks; activity-based checklists |
| Data Cleaning [x] | Enterprise | https://www.odoo.com/documentation/latest/applications/productivity/data_cleaning.html | Find duplicate records; merge rules; normalise text; recycle bin of stale records |

## Customization
| App | Edition | URL | Key features |
|---|---|---|---|
| Studio | Enterprise (Custom plan) | https://www.odoo.com/app/studio | No-code app and view editor; custom fields and models; automation rules; approval rules; PDF report designer; export customisation |

## Counts per category
| Category | Apps |
|---|---|
| Websites | 6 |
| Sales | 6 |
| Finance | 9 |
| Inventory & Manufacturing | 8 |
| Human Resources | 9 |
| Marketing | 6 |
| Services | 6 |
| Productivity | 10 |
| Customization | 1 |
| **Total** | **61** |

Of these, 49 appear on the official all-apps page and 12 (marked [x]) come from the editions table, docs or forum or general knowledge. Edition split is approximate (see caveats).
