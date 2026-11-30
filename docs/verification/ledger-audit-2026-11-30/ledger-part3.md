# LEDGER.md lines 2600-3900 audit (sections 24ai, 24as, 24w, 24ao, 24aq, 24ar, 24ap, 24af, 24az, 24ba, 24bc, 24bd, 24at, 24aw, 24bb, 24ay, 24au, 24av, 24ax)
Read all lines 2600-3902. Checkout /tmp/wt2. Status: BUILT / PARTLY / NOT BUILT / EXCLUDED / DEFERRED.

## UNASSIGNED (NOT BUILT or PARTLY, no brief task covers it)
| Section:line | Item | Status | Evidence | What to build |
|---|---|---|---|---|
| 24ai:2662 | Signed-pack registry route that calls `applyPack`; `PACK_SIGNING_KEYS` read | NOT BUILT | only pack-apply.ts and 2 tests reference applyPack/PACK_SIGNING_KEYS; no route | Registry route (upload pack, verify digest+ed25519, applyPack), read PACK_SIGNING_KEYS from config |
| 24ai:2667 | FK on `applied_by` and `tenant_pack_reviews.author` (still open) | NOT BUILT | no FK in migrations | Decide (vendor author has no membership): nullable FK or vendor-person table |
| 24ai:2704 | Run `VALIDATE CONSTRAINT` on ext_code CHECK; routes that take `ext_code` need the same pattern in the contract schema (else 500) | NOT BUILT | migration 2020 only; no VALIDATE migration; no pattern in packages/contract | Add schema regex/refine on ext_code inputs; a migration validating after scan |
| 24ai:2731 | Rate counts survive rollback for the other `consumeRate` callers (API keys, WhatsApp, inbound email) | NOT BUILT | still counted in own tx: apikeys/auth.ts, channels/dispatch.ts, inbound/intake.ts | Move to the route-gate pattern |
| 24ai:2611 | Per-test pool leak in real-PG test files (max_connections stays 100) | NOT BUILT | no fix found | End pools per test, then cap connections |
| 24ap:3145 | Session claim/loan/fine for a leaver not worked into a payslip; loans do not accumulate a balance beyond first instalment; a hold does not touch Settlements; payslipInput still carries LN-2041 at Oct balance | NOT BUILT | residual list; no later fix found in payfx | Extend payfx for leavers, loan balance roll, hold into Settlements |
| 24aq:2908 | Held salary, fines, bonus and commission sends have no recipient and no note; pay requests have no GM list of their own | PARTLY | 24ap added decision items for pay requests/bonus runs; held/fine/commission notes unverified | Bell/To-do recipients for those sends; GM pay-request list |
| 24ao:2859 | New-hire demo residuals: no gender field (leave rule treats joiner as male), no Arabic name/role, EID/IBAN "not on file", joiner has no payslip/leave balance; palette not driven | NOT BUILT | `gender` absent from apps/web/src/people | Gender field on Add employee; Arabic name/role fields |
| 24at:3340 | Resignation residuals: accepted person gets no leaver checklist or settlement figure; status stays "active" after last day; no agreed shorter notice or notice start edit; palette does not find a resignation; Arabic letter prints "?" in PDF | NOT BUILT | no `resign` in shell/records.ts; resign/ module only | Add checklist+settlement link, status move to left, notice override, palette rows, Arabic PDF font |
| 24az/24av:3739 | API pay correction AFTER approval (wrong overtime, missed deduction): own record, other-owner sign-off, superseding file | NOT BUILT (web demo has rectification in apps/web/src/payrun/flow; API only has 24ac account corrections) | spec 2026-11-29-api-pay-computation.md section 7 "not built"; no pay-correction contract | Contract+route+migration for pay corrections (24ac pattern) |
| 24ba:3207 | Other payment (bonus, commission, settlement, reimbursement, rectification) as separate record with own chain and ledger entries, on the API | PARTLY | web demo BUILT apps/web/src/otherpay; no Other-payment routes in packages/contract | API record, chain, payment record, ledger events |
| 24ba:3218 | Whether an Other payment goes in WPS file or ordinary transfer (ask bank/lawyer) | DEFERRED (owner: check with bank/lawyer; 24bc no bank assumed) | MASTER-FEATURES line 628 | Nothing until facts arrive |
| 24bb:3529 | Art 30(4) sick-child / post-maternity paid leave payslip step | NOT BUILT | not-computed.ts lists it as "Not computed"; leave-pack has values only | Payslip step in engine `payroll/days.ts` |
| 24bb:3531 | ER misconduct case for unpaid sick leave | NOT BUILT | only apps/web/src/intel/workforce/whatif.ts mentions misconduct | ER case type fed from absence |
| 24av:3744 | Leaver settlement still outside the salary file; deduction amounts stored in clear | NOT BUILT | residual; task 7(2) is bulk settlement only | Settlement into file path (needs bank facts, 24bc); seal deduction amounts |
| 24ax:3763 | Payables Statement check (`#/payables/statement`) is a stand-in and not wired to Pay > Bank reconciliation | NOT BUILT | no `payables` import in apps/web/src/recon, bankfeed, pay | Feed paid batches into recon matching (brief 1 and 4(3) mention recon but not the payables batch link: make explicit) |
| 24ax:3786 | Payables screens do not call the API slice B (web demo only) | NOT BUILT | residual; apps/web/src/payables uses state | Wire through API client when real mode is built |
| 24ax:3773 | e2e/docread.spec.ts still asserts "Booking comes with the finance ledger"; source text in docread/List.tsx still says "a later step" although ledger and payables now exist | PARTLY | apps/web/src/docread/List.tsx:127, e2e/docread.spec.ts:89 | Reword both, link to Bills (owner agreed per log) |
| 24ax:3779 | English screens avoid the word "bank" (tenant-words ratchet) | DEFERRED (owner decision wanted) | log | Owner says; then move baseline |

## ALL OTHER ITEMS
| Section:line | Item | Status | Evidence / covered-by | Note |
|---|---|---|---|---|
| 24ai:2678 | recentMfa on the two pay-file downloads and signOffAccountCorrection | BUILT | packages/contract/src/routes-pay.ts:53,63; routes-pay-fix.ts:31 | |
| 24ai:2680 | Web step-up screen and mock knowing the code (a user hitting MFA_RECENT_REQUIRED can only sign in again) | NOT BUILT | no step-up in apps/web/src/api/mock; only error texts | COVERED-BY 24 (SEC-005) for the demo code; Arabic texts: COVERED-BY 12 native-review pack |
| 24ai:2680 | MFA window 15 min was an unruled number | DEFERRED (owner can overrule) | config-ops.ts | |
| 24ai:2696 | Master-key rotation residuals: `derive()` pinned to oldest key; SSO states not re-sealed; no re-seal on read; not tested at production size | NOT BUILT | crypto/keyring.ts, crypto/rotate.ts, rotate-master-key job exist | COVERED-BY 24 (SEC-016, "wire what exists, document deployment-only") |
| 24ai:2715 | Other deleting paths: sweep-files, purge-wfh (data never deleted) | BUILT | packages/api/migrations/2034_archive_not_delete.sql, db/files-sweep.ts | archive, not delete |
| 24ai:2724 | Delivery jobs not in the in-process scheduler; need cron | PARTLY (by design) | jobs/jobs.ts inProcess only on throttle-purge, channel-purge; runbook 5.1 | COVERED-BY 24 (PLT-015 deploy kit) |
| 24ai:2778 | Not run: ledger-kernel/posting tests, docker build, web unit+e2e, CI | NOT BUILT (QA) | | COVERED-BY Release gate sessions A-C |
| 24as:2784 | Demo: browse anywhere, entries reflected, no blank page, no dead control | BUILT | 24w ratchet e2e/blank-pages.spec.ts; people-overlay.ts; payfx/; reload-keeps-story demo/persist.ts | |
| 24as:2790 | No "delete my data" for staff; removal done outside app | SUPERSEDED/EXCLUDED then replaced | later ruling 24dc (privacy removal as client policy) | COVERED-BY 10(3); apps/web/src/setup/privacy exists |
| 24as:2795 | Retention periods / right to erasure per client for a lawyer | DEFERRED | MASTER-FEATURES SEC-021 OPEN QUESTION | |
| 24as:2797 | Manar One port list (backup/recovery, key loss, nightly audit, migration rehearsal) later | DEFERRED | 24as ruling | PLT-015 backups+restore test COVERED-BY 24 |
| 24as:2799 | Extras list for bank demo / salary cards: nothing built until owner approves | EXCLUDED until approved | MASTER-FEATURES WPS-014 OPEN QUESTION (ruling 24as) | |
| 24w:2829 | New state-made lists need allow-list entry with reason | BUILT (rule) | apps/web/e2e/blank-allow.ts | |
| 24ao:2855 | Audit gaps for new-hire sign-off | BUILT | audit-gaps.ts (24ar) | |
| 24ar:3067 | Residuals: golden texts by replacement not regenerated; e2e specs (expiry-papers, sign-in-access, messages, audit trail counts) not run; photos of restored clock event unopenable; people-overlay and audit new-hire line must merge to one line | PARTLY | QA | COVERED-BY Release gate; golden regen COVERED-BY 14 |
| 24af:3173 | Findings Najma #/doc, intel specs drift, dead tiles | BUILT | fixed in 24au (docs/catalogue.ts, RouteBoundary.tsx) | |
| 24af:3168 | Cross-role journeys J2, J3 failing | BUILT | 24au: pay/Expenses.tsx, expenses-reflect.test.tsx | |
| 24az:3183 | Pay run chain HR prepares, Finance checks, GM signs off; per-client chain | BUILT | apps/web/src/payrun/flow/words.ts (chain.hr-finance-gm), packages/api/src/payroll/chain.ts | |
| 24az:3187 | No recall after issue; rectification, never edit | PARTLY | web: payrun/flow IssuedNote.tsx, LifeCard.tsx; API pay correction missing (see UNASSIGNED) | |
| 24az:3190 | Pay computed from inputs; policy thresholds/rounding versioned, audited, missing inputs named | BUILT | migration 2030_pay_computation.sql (payroll_policy_versions), 24av | |
| 24bc:3223 | No work on an assumed bank; trust/procurement list is a reference, not a work order | EXCLUDED (owner 24bc) | | |
| 24bd:3235 | In-house security review run late; bank requirement list kept verbatim, mapped, evidence, status | NOT BUILT (waits for bank list; docs/ops has no mapping) | | COVERED-BY 24 (SEC-020); DEFERRED until the list arrives |
| 24bd:3238 | No outside penetration test | EXCLUDED (owner 24bd) | | |
| 24aw:3447 | Other dues (notice pay) have no account in matrix, not posted | NOT BUILT | log | COVERED-BY 21 (FIN-024) partly; owner to map |
| 24aw:3449 | Expense claim account map ("nothing posts until owner decides map") | BUILT | apps/web/src/ledger/areas.ts (expense account map), derive.ts expenseClaimPosting | |
| 24aw:3432 | Employer social security (5110) not computed in the journal | PARTLY | accounts exist (ledger/accounts.ts) | COVERED-BY 7(4) |
| 24bb:3498 | Absence not recalculated into run totals/headline | NOT BUILT | residual | COVERED-BY 7(7) and 25 (policy-gated) |
| 24bb:3529 | Late and overtime policy effects | NOT BUILT in demo | engine time/day-sheet only | COVERED-BY 20 (LEA-019), 7(7) |
| 24bb:3531 | Hajj leave | PARTLY | leave-pack.ts leaveHajjDays value null "unsourced"; kind exists in absence/rules.ts | Company policy only, no sourced entitlement: DEFERRED to lawyer |
| 24bb:3503 | Sick/unpaid day basis (working vs calendar); Executive Regulation not re-read | DEFERRED (lawyer) | | |
| 24bb:3523 | Real in-app video | EXCLUDED (24bh) | calls.provider links only: apps/web/src/absence/calls.ts | |
| 24ay:3573 | Tenant words left items (home.routingNote Arabic, six salary-file keys); T4 browser leak scan not run | PARTLY | | COVERED-BY 12 (Arabic), Release gate A |
| 24au:3651 | ops/Front.tsx unreachable | BUILT/resolved | file no longer exists in apps/web/src/ops | |
| 24au:3668 | Golden texts need reviewed rewrite; leak walks not run; hire/claim journeys not checked in Arabic | PARTLY | | COVERED-BY 14 (golden), Release gate A, 12 |
| 24av:3720 | Finance journal for deductions/held payee must read payslip fields | BUILT | packages/api/src/ledger/payroll-events.ts deductionTerm, deductions | |
| 24av:3740 | Approval chain (spec section 10) | BUILT | packages/api/src/payroll/chain.ts, chain-store.ts | |
| 24av:3744 | Sick and maternity pay need payroll_kind policy row | BUILT | packages/api/src/leave/payroll-kind.ts | |
| 24av:3706 | GCC national refused by name (no sourced rule) | NOT BUILT | | COVERED-BY 29 |
| 24av:3746 | No web screen for the API pay run (demo keeps own copy) | NOT BUILT | | COVERED-BY 25 (PAY-038 shared figures) |
| 24ax:3770 | Finance seats listed in nav/seats.ts | BUILT | apps/web/src/nav/seats.ts:85,108 | |
| 24ax:3787 | No foreign currency, credit notes, purchase orders, payment file in payables | NOT BUILT | | COVERED-BY 21 (FIN-025), 17, 4(4) |
| 24ax:3837 | Ledger consumes payables events interface | BUILT | apps/web/src/ledger/supplier.ts uses ledgerEvents | |
| 24bh:3903 | (outside slice header only) meeting links now, AI assistant later | see next slice | | COVERED-BY 2, 30 |

## Counts (rows above; UNASSIGNED rows counted once)
Unassigned: 16 (NOT BUILT 12, PARTLY 4; includes 2 DEFERRED owner items listed in that block).
Other block: BUILT 14, PARTLY 8, NOT BUILT 9, EXCLUDED 4, DEFERRED 5 (approx; rows with two statuses counted by first).
