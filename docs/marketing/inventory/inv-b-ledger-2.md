# Inventory B: LEDGER.md lines 2233-5607 (sections 24ak to 24cu)

Read in full: LEDGER.md 2800-5607, plus 24ak, 24am, 24an, 24al, 24aj, 24as (2233-2357, 2782-2803) because the brief named them. Nothing is invented; every row cites a ledger section and line.

Status key:
- BUILT: the ledger says built (web demo, engine and/or API). Screen or package confirmed to exist in `apps/web/src` or `packages` (directory check, not a run). "(demo)" means web demo only; API not built.
- AT HANDOVER: built, but dormant or generic until a client supplies a policy, bank detail, chart or thresholds at onboarding.
- PLANNED: owner direction or ruling, not built, intended.
- DEFERRED: explicitly "later", "not built" with a reason, or waiting on a source or an owner decision.
- RULING: owner rule, not a feature.

Arabic text is authored by Claude and marked "needs native review" throughout; no row claims compliance or lawfulness.

## Feature table

| Feature | Module | Status | Customer outcome | Ledger section, line |
|---|---|---|---|---|
| New hire overlay: sign-off makes the joiner appear in People, org chart, pickers, headcount report, pay run "Joining next run" | People, Pay run | BUILT (demo) | A hire approved once shows everywhere a person would look | 24ao, 2832-2873 |
| Add employee button (HR) | People | BUILT | HR can add a person from the People page | 24ao, 2858 |
| Profile detail change request updates the record after approval | People | BUILT (demo) | An approved change of details appears on profile, chart, pickers | 24ao, 2843-2849 |
| Staff requests queue (questions, air tickets, change of details) feeding HR Home tile, nav count, compliance row | Staff requests | BUILT (demo) | HR sees what staff asked in one list | 24aq, 2883-2891 |
| My requests and letters list (letters, tickets, questions, changes, access, claims, IT requests) | Me, Home | BUILT | Employee sees every request and its state | 24aq, 2892-2894 |
| To-do and tile reflections (corrections, hires, renewals started, reviews due) | Home | BUILT | The person who must decide is told | 24aq, 2894-2900 |
| Bell notes per event, optional Arabic wording, no amounts in titles | Home inbox | BUILT | Right person notified without leaking pay | 24aq, 2897-2902 |
| Palette finds requests, claims, tasks, leave, hires, corrections made in session | Shell | BUILT | Quick search finds new records | 24aq, 2905-2906 |
| Audit trail covers every demo action type (typed handlers plus written exemptions); undo writes its own line; no amounts | Audit | BUILT | Every action is on record without exposing pay | 24ar, 2912-2973 |
| Audit coverage test fails on any unaudited action | Audit | BUILT | Trail cannot silently miss an action | 24ar, 2960-2970 |
| Keep the demo story across a reload; "Reset the demo story" and ?reset=1 | Demo shell | BUILT | Entries survive a reload; presenter can restart | 24ar, 3005-3050 |
| Audit tamper switch not kept after reload | Audit | BUILT | Tamper demo stays a deliberate presenter action | 24ar, 3027-3031 |
| Session pay effects: claims, corrections, loans, advances, recovered fines, bonuses land in the next run; a salary hold changes October | Pay (payfx) | BUILT (demo) | A decision is visible on pay run Review, Expenses, payslip "Next run, so far", journal | 24ap, 3085-3148 |
| Salary hold: person held out of the file, flows to Home, file records, Holds page, journal, People flag | Pay | BUILT (demo) | Held salary excluded and shown everywhere | 24ap, 3098-3108 |
| Deductions through the engine with Article 25 caps, deferred remainder shown | Pay | BUILT (demo) | Deductions never exceed the cap; remainder carried | 24ap, 3109-3114 |
| Pay requests and sent bonus runs as approval items (To-do, bell, audit); Send for sign-off, Sign off, Decline, Undo | Pay | BUILT (demo) | Pay decisions reach the checker | 24ap, 3121-3130 |
| E2E suite in named shards run one at a time on a small machine | Engineering | BUILT | Repeatable proof the product works | 24af, 3151-3177 |
| Cross-role journeys J1 to J6 (employee acts, HR or GM sees) | QA | BUILT | Owner's demo definition is tested | 24af, 3173-3175 |
| Pay-run approval chain: HR prepares, Finance checks, General Manager signs off; per-client setting (Setup, Who signs off what) | Pay run | BUILT (demo and API) | Client chooses its own chain | 24az, 3179-3189; 24bf, 4110-4125; 24bg, 4040-4062 |
| No recall once the salary file is issued; before issue, back to draft; after issue a change is a rectification | Pay run | BUILT | Issued run is never edited | 24az, 3187-3189; 24bg, 4066-4068 |
| Payroll computed from inputs (overtime, absence, unpaid leave, loans, deductions, joiners, leavers); missing inputs named | Payroll engine, API | BUILT (API) | Pay follows real inputs, not a salary figure | 24az, 3190-3196; 24av, 3673-3747 |
| Per-client payroll policy (overtime threshold, rounding), versioned and audited | Payroll, API | AT HANDOVER | Client rules such as ignoring overtime under 30 minutes | 24az, 3193-3196; 24av, 3736-3738 |
| One payroll per pay group per month; a second payment is an "Other payment" | Pay | BUILT | Bonus or commission never mixes into payroll totals | 24ba, 3200-3217 |
| Other payments (bonus, commission, leaver settlement, reimbursement, rectification) with own chain, labelled "Not a payroll", own journal | Other pay | BUILT (demo) | Off-cycle payments controlled and clearly separate | 24ba, 3207-3213; 24bf, 4153-4163 |
| Rectification of a paid run (linked to the run and reason, one per returned line) | Other pay | BUILT (demo) | Wrong or returned payments fixed without editing the run | 24ba, 3214-3217; 24bf, 4157-4161 |
| WPS route as a setting (required, excluded, unconfirmed); no bank assumed | Pay, Setup | AT HANDOVER | Route set once the bank is known | 24bc, 3221-3233 |
| In-house security review and penetration test, run late on the finished build; bank requirement list mapped line by line with evidence | Security | PLANNED | Each bank requirement shown met with evidence | 24bd, 3235-3253 |
| Bank hosts the product on its own server | Deployment | PLANNED | Meets the bank's hosting regulation | 24bd, 3237-3239 |
| Resignation request: prepared editable letter, chain (manager sign-off, HR accept), last working day from notice rules | Resign | BUILT (demo) | Employee resigns in-app with correct notice dates | 24at, 3255-3322 |
| Resignation shown in To-do, bell, Home tile, profile pill, audit, item page, People Resignations, Pay Exit | Resign | BUILT | Everyone involved sees it | 24at, 3310-3323 |
| General Manager sign-off of HR-recorded endings | People moves | BUILT | HR-recorded endings can become accepted | 24at, 3301-3309 |
| Finance ledger: journals, chart of accounts, posting matrix, trial balance, periods and close | Ledger | BUILT (demo; engine rules in API) | Payroll posts to books and ties to the trial balance | 24aw, 3375-3468 |
| Manual journals (HR prepares, GM signs, reversal with reason) | Ledger | BUILT | Controlled manual postings | 24aw, 3394-3397 |
| Periods open, soft-closed, closed; late posting goes to next open month | Ledger | BUILT | Closed months stay closed | 24aw, 3411-3415 |
| Mark salary file paid posts the clearing journal; statement match posts second clearing step | Ledger, Pay | BUILT | Reconciliation confirms salaries paid and entries sit in the matrix | 24aw, 3433-3445 |
| Final settlement posts through engine rule | Ledger | BUILT (demo) | Leaver dues post to books | 24aw, 3446-3448 |
| Pay-run Undo removes its journal and dependents | Ledger | BUILT | Books follow the source | 24aw, 3452-3454 |
| Leave rules per Articles 29 to 34 with one band function shared by payslip and balance | Engine leave, Absence | BUILT | Leave balance and pay band cannot disagree | 24bb, 3470-3489 |
| "Not paid in full" list before release with reason and engine difference | Pay run Review | BUILT (demo) | HR told before release who is not paid in full and why | 24bb, 3490-3499 |
| Sick leave proof kept on the leave record (PDF or image, 5 MB; private to HR and the person) | Absence | BUILT (demo; file in tab memory) | Certificate kept; manager sees only "Proof received" | 24bb, 3500-3513 |
| Unexplained absence after a cut-off (default 10:00): message, call, record as sick/other/unauthorised, keep open | Absence | BUILT | HR told when someone does not turn up and told nobody | 24bb, 3514-3521 |
| Call button writes meeting link, who and when to chat and trail (provider setting, default off) | Absence, Messages | BUILT | Start a call using the client's chosen tool link | 24bb, 3522-3528 |
| Late and overtime policy effects; Art 30(4) sick-child step; ER misconduct cases; Hajj leave | Leave | DEFERRED | Not built: no policy or entitlement in repo | 24bb, 3529-3531 |
| Tenant words: client's own bank and salary-file words; second bank (El Nilein) entry | Tenant | BUILT | Each client sees its own institution's words | 24ay, 3541-3601 |
| Error boundary per route ("This page could not open", Reload, Back to Home) | Shell | BUILT | One page failing does not take the app down | 24au, 3622-3628 |
| HR Expense claims list shows claims sent in the demo with step and link | Expenses | BUILT | HR sees staff claims arrive | 24au, 3655-3658 |
| API pay run computes pay from stored records (leave, timesheets, pay terms, deductions, policy versions) | API payroll | BUILT (API) | Pay run is a computation, not typed amounts | 24av, 3673-3698 |
| Typed monthly amounts refused; half-day absence is a named problem; GCC national refused by name until sourced | API payroll | BUILT | Computed pay cannot be overridden | 24av, 3705-3711 |
| Approval recomputes from the stored snapshot, refuses if gross or net moved | API payroll | BUILT | Approved run matches what was checked | 24av, 3712-3714 |
| API approval chain (versioned, different person per step, MFA on last step) | API payroll | BUILT (API) | Approval chain enforced in the database | 24bg, 4040-4062 |
| API pay correction after approval | API payroll | DEFERRED | Not built (spec 7a, 10a) | 24av, 3740-3743; 24bg, 4069-4072 |
| Approvals inbox kind per chain step; chain per pay group | API, Home | DEFERRED | Not built | 24bg, 4069-4071 |
| Supplier payables: suppliers, bills, payment batches, statement check | Payables | BUILT (demo; API slice B not wired to screens) | Pay suppliers with second-person sign-off | 24ax, 3749-3835 |
| Supplier payment-account change needs second-person sign-off | Payables | BUILT (demo and API spine) | Prevents payment-detail fraud | 24ax, 3793-3795; 24bq, 5166-5168 |
| Bills from signed-off supplier-invoice drafts of Documents read; VAT checks, duplicate detection | Payables | BUILT (demo) | Invoice to booked bill with checks | 24ax, 3796-3815 |
| Payables journals (bill booked, batch paid, payment cleared) feed the ledger | Payables, Ledger | BUILT | Supplier payments reach the books | 24ax, 3837-3858; 24bq, 5160-5164 |
| Payables: foreign currency, credit notes, purchase orders, payment file, reverse charge | Payables | DEFERRED | Not built | 24ax, 3786-3787 |
| Statement reading for payables (lines are typed) | Payables | DEFERRED | Live statement reading not built | 24ax, 3761-3763 |
| Meeting links now (client's chosen tool, e.g. Microsoft Teams); no in-app video | Messages | BUILT | Join a meeting from the app via the client's tool | 24bh, 3905-3908 |
| AI meeting assistant: summary on a button, minutes, proposed tasks (optional, extra cost) | Messages | PLANNED | Minutes and tasks from meetings, with consent and audit | 24bh, 3909-3921 |
| Order of closing steps: builds, advisor review, full walkthrough, UI upgrade, deploy only on owner say-so | Process | RULING | Delivery sequence | 24bi, 3923-3932 |
| Cut-off day per client (`payroll.cutoffDay`): entries after it go to next month | Pay settings | AT HANDOVER | Each entry says which month's payroll it enters | 24bj, 3936-3941; 24bk, 4411-4421 |
| Missing payment account: red flag, notification to HR, held out of the file; policy hold, manual or pay next month | Pay, HR flags | BUILT (hold); AT HANDOVER (other two, wording only) | HR cannot miss a person without an account | 24bj, 3942-3946; 24bk, 4393-4410 |
| No manual edits of computed pay; costs entered as inputs | Pay | BUILT | Computed pay cannot be overwritten | 24bj, 3947-3951; 24bk, 4422-4428 |
| Half day (4 h, 3 h minimum), standard day 8 h plus 60 min break as client settings | Absence policy | AT HANDOVER | Short days classified and shown | 24bj, 3952-3953; 24bk, 4442-4451 |
| Hours below the standard flagged to HR and the employee; employee writes to HR with a reason; HR marks justified or not | Attendance, Home | BUILT (flag only) | Shortfalls explained, not guessed into pay | 24bl, 4086-4096; 24bk, 4460-4474 |
| In-app attendance (selfie, location, timestamp) and device punches from the client's biometric system | Time, Clock | BUILT (in-app); DEFERRED (devices per client) | Time comes from real records | 24bj, 3954-3958; 24by, 4328-4329 |
| Pay computation reading attendance records | Payroll | DEFERRED | Web side built, pay side not | 24bk, 4492-4493 |
| Unjustified absence: red flag, HR records justification; payslip never carries the reason; pay effect behind `payroll.payUnjustifiedAbsence` (off) | Absence | BUILT; AT HANDOVER (pay effect) | HR sees unjustified absences; pay changes only if policy says | 24bj, 3967-3970; 24bk, 4452-4459; 24ch, 5080-5093 |
| Emiratisation and Nafis built-in rules and views (headcount band, targets, gap, hires needed, Emirati records, Nafis periods, GCC and pension) | Emirati | BUILT (rule pack, 67 rules, indicative) | Shows whether a company must hire more to meet target | 24bj, 3959-3963; 24bt, 4605-4657 |
| Emirati count changes need a second person's sign-off | Emirati | BUILT | Count changes are controlled | 24bt, 4630-4632 |
| Emiratisation targets after 2026, Nafis amounts, contribution formula, bank or insurer target | Emirati | DEFERRED | Sources not found; shown as unsourced | 24bt, 4674-4685 |
| UAE-national pension on the payslip | Payroll | DEFERRED | Stays "Not computed" | 24bt, 4641-4645 |
| GCC national gratuity | Engine | DEFERRED | Refused by name until a source exists | 24bt, 4646-4649, 4684 |
| Expense category to ledger account map (23 categories; change with second-person sign-off) | Ledger, Expenses | BUILT (demo) | Claims post to the right account; "confirm with the accountant" | 24bj, 3964-3966; 24bn, 4846-4921 |
| Claim posts Dr expense, Dr VAT held, Cr 2130; repaid with the file | Ledger | BUILT (demo) | Claim shows in books and repayment clears | 24bn, 4886-4896 |
| Expense map in the API | API | DEFERRED | Spec note only | 24bn, 4912-4914 |
| Hiring requisition: package and requirements, template library, allowance breakdown, experience, nationality "Does not matter", optional Finance check | Hiring (hirepol) | BUILT (demo) | Requisition captures the offer and follows a client chain | 24cc, 4375-4378; 24cf, 4923-4963 |
| Job post draft with years asked; referral page link | Recruiting | BUILT (demo) | Post from requisition; referral programme page | 24cf, 4959-4963 |
| Publishing job posts outside | Recruiting | DEFERRED | Seam only | 24cf, 4962-4963 |
| Requisitions API | API | DEFERRED | Not extended | 24cf, 4964 |
| Leave salary in advance: request before vacation, client limits, chain, recovery through pay effects | Leaveadv | BUILT (demo) | Employee asks for leave pay in advance; recovered in instalments | 24cc, 4382-4383; 24cf, 4966-4988 |
| Leave-advance payment posts to the books | Leaveadv, Ledger | PLANNED | Employee-receivable entry (backlog build item) | 24cf, 5003-5005; 24co, 5519 |
| Hiring chain of HR alone (one step) | Hiring | DEFERRED | Not built | 24cf, 5012-5013 |
| Warnings from attendance: rules (late, unjustified absence, hours below standard), ladder, letters, 30 and 60 day clocks, grievance, held on file | Warnings | BUILT (demo); AT HANDOVER (rules OFF until client policy) | Warning letters generated from attendance and held in the system | 24cc, 4368-4370; 24ce, 5169-5236 |
| Warning letter prints as PDF (English text only) | Warnings, PDF | BUILT | Printable letter on tenant letterhead | 24ce, 5220-5222 |
| Warnings: deduction, suspension, loss of raise, dismissal | Warnings | DEFERRED | Not built; stay with HR and exit routes | 24ce, 5208-5211 |
| Settlement document issued from the computed settlement, signed by the leaver in-app, cancellation locked until signed | Exit docs | BUILT (demo) | Employee signs end-of-service and leave encashment dues before cancellation | 24cc, 4355-4364; 24cd, 4752-4780; 24cl, 5283-5326 |
| Termination routes: resignation, company notice, dismissal Art 44, probation, closure, insolvency (steps listed with article) | Exit docs, engine routeDues | BUILT | HR follows a sourced route per ending | 24cc, 4365-4372; 24cd, 4787-4810 |
| Notice period default 40 days with per-contract override (30 to 90 validated) | Exit | BUILT; AT HANDOVER (values) | Notice follows the client's contract | 24ck, 5020-5022; 24cl, 5327-5332 |
| Owed notice allowance taken from settlement (switchable per client, removable per case with a reason) | Exit | BUILT | Short notice shown as a signed line | 24ck, 5023-5026; 24cl, 5333-5339 |
| Notice days served derived from attendance records, no typed day count | Exit | BUILT | Nothing entered by hand | 24cm, 5417-5427; 24cn, 5428-5476 |
| Closure and insolvency notice pay | Exit | DEFERRED | "Needs HR decision"; HR may add a line with a reason | 24cd, 4797-4799; 24ck, 5027-5029; 24cl, 5340-5343 |
| Redundancy pay, Savings Scheme, unemployment insurance, Art 47 compensation | Exit | DEFERRED | Not computed | 24cd, 4802-4806 |
| Earned wage access | Pay | DEFERRED | Not a headline feature; any version is employee opt-in per client policy | 24cc, 4357-4359 |
| Overtime windows, holiday overtime, attendance tolerance, validated-hours-only, missing-hours days | Time, Pay | AT HANDOVER | Configuration applied when client policy is given | 24cc, 4373-4374 |
| Group health insurance, telehealth, pharmacy | n/a | RULING | Not ours (PRO's job) | 24cc, 4379-4380 |
| Multi-currency | Finance | DEFERRED | Only if a client asks | 24cc, 4381 |
| Arabic PDFs: mirrored right-to-left pages, shaped Arabic fonts, letterhead, optional Arabic-Indic digits | PDF | BUILT | Arabic documents print correctly | 24bz, 4495-4515 |
| Arabic letter templates; native-speaker review | PDF, i18n | DEFERRED | Not done | 24bz, 4514-4515 |
| Arabic as a visible option in the top bar beside light and dark | Shell | BUILT | Switch language any time (untranslated screens stay English) | 24bz, 4333-4340 |
| Payment channel port (file download, email, Demo channel, host to host) with funds confirmation and per-payment status | Payments (engine, API, web) | BUILT (Demo channel) | Salary file send tracked; funds status honest | 24cb, 4517-4591 |
| Demo channel clearly labelled; returns lines to exercise the rectification path | Pay step | BUILT | Feature shown without a bank | 24cb, 4542-4566 |
| Direct bank payment (host to host, per bank) | Payments | DEFERRED | Needs the bank's file template or API | 24cb, 4568-4573; 24by, 4325-4326; 24bz, 4345-4346 |
| One system: payroll, ledger and books, no double entry | Ledger | BUILT | Paid payroll posts to the client's chart once | 24bz, 4341-4344 |
| File's life on Pay step: issued once, submitted (where, reference), paid or returned per person, reconciled, closed; second issue refused | Pay run flow | BUILT (demo) | Full record of the salary file from issue to close | 24bf, 4134-4152 |
| Finance check page (totals only, send back with a reason) | Pay run | BUILT | Finance seat checks without seeing person pay | 24bf, 4119-4125 |
| Finance seat sees an Other payment's type, reason and amount, not the payee name | Other pay | BUILT; owner decision pending | Controlled visibility | 24bf, 4170-4171, 4251-4255 |
| API for the chain, file lifecycle and Other payments | API | DEFERRED | Not built (spec 10.1) | 24bf, 4226-4228 |
| Journal export (generic and summary, CSV or Excel) tied to the trial balance, with export log | Gexport | BUILT | Auditors and the client get a ledger file that ties to the books | 24bx, 4687-4736 |
| Client chart and account mapping (paste or CSV, dry run, second-person sign-off) | Setup, Accounting | BUILT | Payroll posts to the client's own accounts | 24bx, 4702-4711 |
| Named accounting connectors (Xero, QuickBooks) and import layouts | Integrations | RULING (declined) | Product keeps clients inside its own accounting | 24ci, 4738-4750; 24cj, 4830-4844 |
| Accounting and bookkeeping to keep growing as modules after the demo | Ledger | PLANNED | More accounting inside the same product | 24ci, 4741-4743 |
| ERP connectors (IA-03) | Integrations | DEFERRED | Left as LATER | 24cj, 4842-4843 |
| Finance fixes: balanced pay journal with deductions and holds, clearing rules, close gate, entity guard, undecided-tax bills blocked, reversal marks bill | Ledger, API | BUILT | Books balance in every case | 24bq, 5125-5167; 24bg, 3978-3996 |
| Clearing steps wired into API (needs file lifecycle and statement match) | API | DEFERRED | Ready but nothing calls it | 24bq, 5143-5147 |
| Leaver settlement one rule: demo and API agree to the fil | Engine | BUILT | Same leaver figure in demo and API | 24bg, 3998-4038 |
| Attendance verb "Log" (Log attendance, Log arrival, Log departure), English and Arabic; "Sign in" only for login | Clock, i18n | BUILT | Clear words | 24cg, 4593-4597; 24ch, 5037-5073 |
| Extra hours, unjustified absence, no account, half day, shortfall are flags only; pay changes only when client policy says | Pay policy | AT HANDOVER | Switch on by policy, no rebuild | 24cg, 4598-4603; 24ch, 5075-5105 |
| Live error monitoring (Sentry-compatible; GlitchTip in UAE preferred; no pay or personal data in reports); /healthz and /readyz | Monitor package, API, web | BUILT (package); DEFERRED (backend install) | Errors reach the team without leaking data | 24al, 2283-2350 |
| Fix session on error: reproduce, fix, test, independent review; plain-language email to owner if it cannot fix | Operations | PLANNED | Errors fixed without owner review | 24am, 2252-2262; 24al, 2291-2305 |
| Deploy to live client systems | Operations | DEFERRED | Off until owner authorises a written policy | 24am, 2263-2266 |
| Data is never deleted: archive, not purge; login sessions kept | Platform | RULING | Records kept for the life of the client | 24ak, 2233-2250 |
| No "delete my data" for staff; access only; removal done outside the app | Setup privacy | RULING | HR records kept, leavers archived | 24as, 2790-2796 |
| Neon and Render for the demo only; real clients choose host and region | Deployment | RULING | No client data on the demo | 24an, 2269-2281 |
| Sign-out reminder: idle dialog and long-session notice | Session | BUILT | Reminder to sign out | 24aj, 2352-2357 (detail beyond range) |
| Blank-page ratchet; filled demo data; single demo "today" | QA, Demo | BUILT | No blank pages in the demo | 24w, 2804-2830 |
| UI direction: hybrid of three concepts (ink typography, short collapsible left rail of at most 7 entries, open-record tabs, list-and-record split with history drawer, command surface, five-step pay-run spine, "where am I" header, phone everyday-jobs grid) | UI shell | PLANNED | Major navigation and visual upgrade | 24cq, 5530-5549; 24bi, 3930-3932 |
| Motion and feedback (hover, press, progress, 120 to 240 ms, reduced-motion path, working words like "Signing off...") | UI | PLANNED | Interface feels alive without bounce | 24cr, 5551-5562 |
| Render deploy of the demo after the UI upgrade and walkthrough | Deployment | PLANNED | Shareable demo link | 24cs, 5564-5579 |
| Phones verified by device matrix (iPhone 14 to 17 WebKit, Galaxy S22 to S24 and Pixel Chromium, portrait and landscape, 44 px targets, 16 px inputs, Arabic layout) | QA | PLANNED (`apps/web/e2e/devices.spec.ts` exists) | Works on phones from 2022 on, proven by machine | 24ct, 5581-5592 |
| Launch film 3 to 4 min, training video 10 to 15 min, PDF of every built feature, 3-page PDF vs Bayzat and Keka | Media | PLANNED | Sales and training material | 24cu, 5594-5607 |
| Repository stays public until UI done; no client names or numbers committed | Process | RULING | n/a | 24bu, 4302-4309 |
| Competitor feature-gap study repeated before each client meeting | Strategy | PLANNED | No competitor-listed feature missing | 24by, 4311-4319; 24bz, 4351-4353 |
| Mobile app | Mobile | DEFERRED | "100% later" | 24by, 4327 |
| Arabic sweep for screens outside catalogues, then un-hide | i18n | DEFERRED | After UI work | 24by, 4330-4331 |
| Manar One port list (backup and recovery, key loss, nightly audit, migration rehearsal) | Platform | DEFERRED | "later" | 24as, 2797-2798 |
| Salary cards and the bank-demo extras list | Pay | DEFERRED | Nothing built until the owner approves a list | 24as, 2799-2802 |
| Decision words "sign off, book, decline", never "approved" | UI words | BUILT | Consistent wording | 24ap, 3123; 24ax, 3834 |
| Hide amounts masks every new page, file and field | Privacy | BUILT | Amounts hidden on screen share | 24aw, 3463-3465; 24bf, 4168-4169 |

## Counts

By first status word of each row: BUILT 87, AT HANDOVER 6, PLANNED 12, DEFERRED 28, RULING 7 (not a feature). Rows marked "BUILT; AT HANDOVER" are counted BUILT.

## Items whose status is unclear

- Sign-out reminder (24aj): section only partly in range; BUILT assumed, `apps/web/src/session` exists.
- Data never deleted (24ak): ruling plus an open conflict on privacy removal; whether archive-not-purge is built in the API is not stated in range.
- Pay computation reading attendance records (24bj 5): web side built, pay side not.
- Cut-off day: built in web, but payfx does not honour it (24bk residual).
- Live monitoring: package built; backend (GlitchTip) only described, not run.
- Phone matrix: `devices.spec.ts` exists; whether the full matrix was run is not recorded in range.
- Where a row mixes statuses (BUILT; AT HANDOVER) it is counted under the first.

## Owner wishes not yet scoped

- Real in-app video for calls (needs media server and data-residency decision), 24bb 3524-3528.
- Whether an Other payment goes in a WPS salary file or by ordinary transfer, 24ba 3218-3220.
- Whether staff data may ever be removed (privacy request path), 24ak 2245-2250.
- Direct bank payment per bank and attendance devices per client, 24by 4320-4331.
- Referral programme "can sit on" hiring, 24cc 4377-4378 (a referral page exists; points not scoped).
- Cut-off day agreed per client; notice pay on closure re-asked in plain words, 24bj 3936-3941; 24ck 5027-5029.
- Who signs hiring or leave advance when HR or the GM is the asker, 24cf 5002-5004.
- Benefits in kind in the notice allowance, 24cl 5374-5375.
- Real-device pass for phones, 24ct 5590-5592.
