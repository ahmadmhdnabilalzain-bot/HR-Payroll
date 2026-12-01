# Plan: post the sales register into the ledger

Branch: `claude/s3-sales-ledger-plan` (from `claude/integration-s2`, HEAD 04efb9f3).
Scope: investigation and plan only. No product code changed.
Problem source: `docs/verification/claude-s2-tax-ledger-2026-12-01.md` on `claude/s2-tax-ledger`, section "Parked".

## Verification key

- **Verified (run)** — executed: the register probe (`tsx`), the demo ledger and CT-view probe (vitest, temporary test file, deleted), and the existing unit tests.
- **Verified (read)** — read in code, file:line cited.
- **Derived** — arithmetic on verified inputs; the inputs are named.
- **UNVERIFIED** — could not confirm; reason given.

Existing unit tests run (`apps/web`, `npx vitest run`): `tests/unit/taxreturns.test.ts`, `tests/unit/ledger.test.ts`, `tests/unit/books-opening.test.ts`, `tests/unit/sales-reflect.test.ts` — **4 files, 82 tests, all passed**. `tests/unit/ct-ledger.test.ts` does not exist and was not run.

---

## 0. Summary

1. The register (`apps/web/src/taxreturns/sales.ts`) is a fixed list of 17 rows for July–October 2026. It has no invoice ids, no receipts, and no link to the sales module (`apps/web/src/sales/`). **Verified (read).**
2. Its only consumer is the corporate tax page: `ct.ts:106` adds it to ledger income. The ledger, trial balance, VAT return and bank never read it. **Verified (read, grep).**
3. **The decisive risk:** `ct.ts:106-110` adds register sales *and* ledger income. Posting the register without changing `ct.ts` double-counts it: profit would be **20,603,860.00** instead of 10,316,660.00. **Derived** from verified inputs (§4.3).
4. With the `ct.ts` change in §7.2 step 3, CT profit stays **10,316,660.00**. Income moves from the register line into 4010. **Derived** from verified inputs.
5. Decisions (§7.1), made by standard practice: VAT output posts to 2310 and the VAT return reads the ledger; register rows post receivable and income, and cash only where a row is marked paid (none are, so no cash posts); the sales module is the source of truth for documented sales, the register is posted as its own source with an explicit guard, and a test proves no sale posts twice.

---

## 1. Where the sales register data lives and how its totals are computed

### 1.1 Source (verified, read)

- `apps/web/src/taxreturns/sales.ts`, 74 lines. The only place the register lives.
- Months: `SALE_MONTHS = ["2026-07","2026-08","2026-09","2026-10"]` (`sales.ts:29-30`).
- Monthly base, fils (`sales.ts:33-39`): `fees-az` standard AZ 145,000,000; `fees-du` standard DU 38,000,000; `export` zero-rated 12,000,000; `margin` exempt 61,000,000.
- Monthly movement `STEP = [0, 1,250,000, -830,000, 2,140,000]` (`sales.ts:42`), applied to the two standard rows only (`sales.ts:49`).
- Row build `monthRows` (`sales.ts:47-54`): date `${month}-25`, id `SI-YYYYMM-k`.
- VAT `vatOf` = `round(net / 20)` (5%) on standard rows only (`sales.ts:44-45`).
- One credit note `CN-202608-1`: 2026-08-12, DU, standard, net 400,000, VAT 20,000 (`sales.ts:57-59`). Subtracted by `netSales` (`sales.ts:70-74`).
- Sorted by date and id (`sales.ts:61-64`).
- Functions: `salesIn(from,to)` (`sales.ts:67-68`), `netSales(from,to)` (`sales.ts:71-74`).

### 1.2 Figures (verified, run)

Probe over `SALES`, `salesIn("2026-07-01","2026-12-31")`, `netSales`:

```
all { net: 1028720000, vat: 36836000, gross: 1065556000, rows: 17 }
```

| Figure in the brief | Meaning | Value | Status |
|---|---|---|---|
| **10,287,200.00** | `netSales` (credit note subtracted); CT line "Fee income, sales register (net of VAT)" | 1,028,720,000 fils | **Verified (run).** Hand check: 1,024,000,000 base + 5,120,000 STEP − 400,000 CN. |
| **368,360.00** VAT | Sum of row VAT less CN VAT | 36,836,000 fils | **Verified (run).** Not read by any screen (§1.4). |
| **10,655,560.00** gross | net + VAT | 1,065,556,000 fils | **Verified (run).** Not shown on any screen. |
| **10,316,660.00** | CT "Accounting profit to date" = `sales + incomeTotal − expenseTotal` (`ct.ts:110`); golden `gm.golden.txt:73805`, `hr.golden.txt:73539` | 1,031,666,000 fils | **Verified (run)** via the probe (§2.2). Not a register total. |
| **375,000.00** | CT "Zero band portion" = `min(taxable, zeroBandUpperFils)` (`corporate-tax.ts:101`; upper 37,500,000 fils at `ct-pack.ts:19`); golden `gm.golden.txt:73811` | 37,500,000 fils | Read. Not a register total; the AED 375,000 zero band, unrelated to the VAT registration threshold. |
| **894,749.40** | "Tax before relief" = `mulDiv(main, 900bps)` (`corporate-tax.ts:104`, `ct-pack.ts:24`); golden `gm.golden.txt:73818` | — | Derived: 9,941,660.00 × 9% = 894,749.40. |
| **9,941,660.00** | "Main band portion" = taxable − zero band (`corporate-tax.ts:102`); golden `gm.golden.txt:73819` | — | Derived: 10,316,660.00 − 375,000.00. |

### 1.3 Consumers (verified, grep and read)

- `apps/web/src/taxreturns/ct.ts:18` — the only importer of `netSales`.
- `ct.ts:106` — `sales = netSales(period.start, asOf)` inside `ctView`.
- `ct.ts:110` — `profit = sales + incomeTotal − expenseTotal`.
- `ct.ts:111` — `revenue = sales + incomeTotal`.
- `ct.ts:131` — `ctReadyFor` uses `netSales` for the SBR revenue test; consumed by `apps/web/src/taxreturns/state.ts:77-79`.
- Screen: `CtPage.tsx:82` → `ctView`; the "Fee income, sales register" row from `explain-ct.ts:119-124`; profit steps `explain-ct.ts:63-72`.

### 1.4 The register's VAT is unused (verified, grep)

`sales.ts:44-45` and `:52` produce a VAT per row. No consumer reads it. The VAT return reads sales documents (§2.1). This is the root of decision D2.

---

## 2. How the ledger is seeded and where income, receivables, output VAT and bank come from

### 2.1 Files (verified, read)

| Stage | File : line | Role |
|---|---|---|
| Live journals | `apps/web/src/ledger/books.ts:24-31` | `booksPostings` = `salesPostings` + stock, assets, pos, purchase |
| Demo opening | `apps/web/src/ledger/books.ts:78-85` | `openingPostings` = `salesOpening` (line 80) + supplier, stock, assets, purchase |
| Feed | `apps/web/src/ledger/sources.ts:103-104` | `books` and `opening` into `buildLedger` |
| Assembly | `apps/web/src/ledger/derive.ts:310-343` (`buildLedger`) | opening first (328-338, series `OB` at 209), then pay run, then books |
| Pay-run journal | `derive.ts:345-372`; `PAY_RULE` `matrix.ts:117`; series `PR` | separate from sales |
| Trial balance | `derive.ts:645-647` (`trialOf`); page `apps/web/src/ledger/TrialPage.tsx:6,19` | sums all journals, including sales (`SI`, `derive.ts:208`) |
| Statements (P&L, BS, cash flow) | `apps/web/src/books/statements/useStatements.ts:43-44` | read `api.ledger.journals`; hold no figures |
| Accounts | `apps/web/src/ledger/accounts.ts` | 1310 at 99-100; 2310 at 143-144; 4010 at 163-164; 1010 at 57-58; 1095 at 65-69; 3090 at 158-162; `cashAccount` 317-318 |
| Cash mode | `apps/web/src/ledger/sources.ts:42-43` | sector `sme` → mode B (1010), else S (1095). The demo ledger holds 1095, so mode S. **Verified (run).** |
| VAT return | `apps/web/src/taxreturns/VatPage.tsx:115` → `taxreturns/vat.ts:156-170` (`vatView`) → `saleDocs` `vat.ts:90-98` → `ledger/books.ts:92-95` → `sales/postings.ts:143-166` (`salesTaxRows`) | Reads **sales documents**, not account 2310. The comment at `vat.ts:33` claims a tie to 2310; the code reads documents. |
| Corporate tax | `taxreturns/CtPage.tsx:82` → `taxreturns/ct.ts:102-119` (`ctView`); `sumsOf` `ct.ts:57-78` reads journals; register at `ct.ts:106` | |
| Bank book | — | **UNVERIFIED.** No screen builds a bank book from 1010/1095. Cash is seen only through the trial balance and statements. |

### 2.2 Demo ledger balances (verified, run)

Probe: `buildLedger(sourcesOf(src.at(INITIAL.ibans), INITIAL, extras, pay))`, the untouched demo story. It has **19 journals, all from source `opening`**. Balances in fils:

| Account | Type | Balance | AED |
|---|---|---|---|
| 4010 Sales income | income | 5,300,000 credit | **53,000.00** |
| 1310 Trade receivables | asset | 3,237,500 | **32,375.00** |
| 2310 Output VAT | liability | 250,000 credit | **2,500.00** |
| 1095 Cash (mode S) | asset | 1,787,500 | 17,875.00 (all modules) |
| 5430 Training | expense | 450,000 | 4,500.00 |
| 6110 | expense | 524,000 | 5,240.00 |
| 6120 | expense | 1,200,000 | 12,000.00 |
| 6210 | expense | 180,000 | 1,800.00 |
| 3090 Opening equity | equity | 11,106,913 credit | 111,069.13 |

CT view on the same journals (`ctView(journals, INITIAL.taxReturns, "2026-10-27")`, period 2026-07-01 to 2027-06-30):

```
sales 1028720000  incomeTotal 5300000  expenseTotal 2354000  profit 1031666000  revenue 1034020000
income: 4010 = 5300000      expenses: 5430 = 450000, 6110 = 524000, 6120 = 1200000, 6210 = 180000
```

So the **ledger net is 5,300,000 − 2,354,000 = 2,946,000 fils = 29,460.00** (verified; was derived before). CT profit = 1,028,720,000 + 2,946,000 = 1,031,666,000 = **10,316,660.00** (verified).

Correction to the earlier draft: the `53,000.00` on the CT golden (`gm.golden.txt:73816`, `hr.golden.txt:73548`) is **4010 income**, not 5430 Training. The 5430 is 4,500.00.

### 2.3 Seeded sales module (verified, read; amounts computed from seed code and matching the probe)

- Invoices `apps/web/src/sales/seed.ts:70-82` (INV-0001..0004; dates include 2026-08-04 and 2026-09-02, `:48`, `:56`).
- Void CN-0001 `seed.ts:85-89`.
- Receipts `seed.ts:91-98` (`rcpt-s1` 2026-09-05, `rcpt-s2` 2026-09-28).
- `SEEDED_IDS` `seed.ts:113-114`.
- Opening postings `apps/web/src/sales/postings.ts:93-119` (`salesOpening`); live postings `:55-82` (`postingsOf`), which skip seeded invoices unless a demo step touches them (`:62`, `touchedOf` `:51-53`).
- Hard-coded accounts `postings.ts:10-12`: 1310, 4010, 2310. Issue journal `:22-27`: Dr 1310 total, Cr 4010 net, Cr 2310 VAT.
- The probe's 4010, 1310 and 2310 match these seeded postings (5,300,000 / 3,237,500 / 250,000).

---

## 3. Standard double entry and chart accounts

### 3.1 Sales invoice (existing pattern, `postings.ts:22-27`)

| Line | Account | Dr | Cr |
|---|---|---|---|
| 1 | 1310 Trade receivables | gross | |
| 2 | 4010 Sales income | | net |
| 3 | 2310 Output VAT | | VAT (omitted when zero) |

### 3.2 Receipt (`postings.ts:113-117`)

Dr cash (1010 in mode B, 1095 in mode S, `accounts.ts:317-318`), Cr 1310.

### 3.3 Register row (proposed)

Each register row is a supply posted on its date (the 25th).

| Row | Dr 1310 | Cr 4010 | Cr 2310 |
|---|---|---|---|
| Standard (AZ, DU) | net + VAT | net | VAT |
| Zero-rated (export) | net | net | — |
| Exempt (margin) | net | net | — |
| CN-202608-1 (swapped) | Cr 1310 420,000 | Dr 4010 400,000 | Dr 2310 20,000 |

Register rows have **no payment data**, so no receipt posts (decision D3).

### 3.4 Chart accounts

- **Exist:** 1310, 4010, 2310, 1095 and 1010 (`accounts.ts:57-69, 99-100, 143-144, 163-164`).
- **Missing:** none needed for income or VAT. Zero-rated and exempt supplies go to 4010, as the sales module does (`postings.ts:25` comment: "One revenue account today"). Splitting export and margin into their own income accounts needs new chart accounts and is optional.

---

## 4. Every figure that would change if the register were posted

Expected values assume the §3.3 posting **and** the `ct.ts` change (§7.2 step 3). They are **derived** from the verified inputs in §1.2 and §2.2.

### 4.1 Inputs (verified)

- Register net 1,028,720,000 fils; VAT 36,836,000; gross 1,065,556,000.
- Ledger before posting: 4010 5,300,000; 1310 3,237,500; 2310 250,000; expenses 2,354,000.

### 4.2 Table

| Page / figure | Current (verified) | Expected after posting | Basis |
|---|---|---|---|
| TB: 4010 Sales | 53,000.00 | **10,340,200.00** | 5,300,000 + 1,028,720,000 |
| TB: 1310 Receivables | 32,375.00 | **10,687,935.00** | 3,237,500 + 1,065,556,000 (no receipts) |
| TB: 2310 Output VAT | 2,500.00 | **370,860.00** | 250,000 + 36,836,000 |
| TB: cash 1095 | 17,875.00 | unchanged | no receipts for register rows |
| TB total | balances | still balances | every journal is Dr = Cr |
| P&L: income | 53,000.00 | 10,340,200.00 | as 4010 |
| P&L: expenses | 23,540.00 | 23,540.00 | unchanged |
| P&L: profit (ledger) | 29,460.00 | **10,316,660.00** | 1,034,020,000 − 2,354,000 |
| BS: receivables | 32,375.00 | 10,687,935.00 | as 1310 |
| BS: output VAT | 2,500.00 | 370,860.00 | as 2310 |
| BS: retained result | 29,460.00 | 10,316,660.00 | P&L to equity |
| Cash flow | net change unchanged | net change unchanged; operating lines move | UNVERIFIED layout; no cash moved |
| VAT return (D2 = ledger) | Box 12 = 2,500.00 (test `taxreturns.test.ts:24-27` expects 250,000 fils) | Box 12 = 370,860.00 for the register months | Box-to-period mapping UNVERIFIED |
| Bank reconciliation / bank book | no bank book found | unchanged | no cash movement |
| CT: "Fee income, sales register" row | 10,287,200.00 | removed; the value appears as 4010 income | `ct.ts:106` |
| CT: accounting profit | 10,316,660.00 | **10,316,660.00 (unchanged)** | §4.3 |
| CT: taxable income | 10,316,660.00 | 10,316,660.00 | no adjustments |
| CT: zero band / main band / tax | 375,000.00 / 9,941,660.00 / 894,749.40 | unchanged | `corporate-tax.ts:101-104` |
| CT: SBR revenue test | `netSales` | ledger income 10,340,200.00 (outcome unchanged; threshold not re-read) | `ct.ts:131` |
| Statements, cash flow, hiroi, trial pages | 32,375.00 / 53,000.00 on screen | move as TB/P&L/BS above | golden `gm.golden.txt:5827-5834, 11444, 12827, 30734-30741` |
| Sales aging | 32,375.00 | unchanged (register posts no sales-module invoices) | golden `gm.golden.txt:62972` |
| Pay-run journal PR-0001 | 938,680.94 | unchanged | separate source (§5) |

### 4.3 The double-count (derived from verified inputs)

- **Without** the `ct.ts` change: profit = register 1,028,720,000 + ledger income 1,034,020,000 − expenses 2,354,000 = 2,060,386,000 = **20,603,860.00**. Taxable income and every band figure roughly double.
- **With** the `ct.ts` change: profit = 1,034,020,000 − 2,354,000 = 1,031,666,000 = **10,316,660.00**. Unchanged.

---

## 5. Headline figures that must NOT move, and proof

Method: producer chains traced by reading (not executed). Independence means no path from the producer to `taxreturns/sales.ts`, to the `sales/postings.ts` postings, or to `salesOpening`.

| Figure | Producer | Independent? | Proof |
|---|---|---|---|
| **Net 933,730.94** (93373094) | `packages/demo-data/src/selectors.ts:59-78`, line 65 | **Yes** | `buildPayRun` (`payroll.ts`) → `slipOf` → `calculatePayslip` (`@payroll/engine`) → `totalsOf`. No sales or taxreturns import. |
| **Gross 938,680.94** (93868094) | same | **Yes** | same chain |
| **File 908,430.94** (90843094), **held 25,300.00** (2530000) | File = `c.sif.total` (`selectors.ts:70`), SIF `packages/demo-data/src/sif.ts:42` (imports `@payroll/wps`, calendar, types). Held = slips without IBAN. | **Yes** | `apps/web/src/payfx/hold.ts:49-52`, `selpay.ts:65` read no sales data. |
| **Oct vs Sep −19,669.06** | `run.totals.net − run.prev.net`; prev from `packages/demo-data/src/pay.ts:191, 249`; back pay `payroll.ts` `backPayOf` | **Yes** (prev-run chain partly traced) | consumers `apps/web/src/home/MakeUp.tsx:39`, `reports/more/Brief.tsx:56` |
| **Leaver 191,702.27** (19170227) | `packages/demo-data/src/settlement.ts` `settlementOf`; `selectors.ts:71-72` | **Yes** (settlement math not read in detail, UNVERIFIED) | settlement journal `apps/web/src/ledger/derive.ts:377-387` from `pay.settlements` |
| **PR-0001 journal 938,680.94** (93868094) | `derive.ts:345-372`; `PAY_RULE` `matrix.ts:117`; lines `sources.ts:61`, `:87` ← `apps/web/src/demo/data/payroll-extras.ts:72-77` ← `packages/demo-data/src/wpe-payroll-extras.ts:159` | **Yes** | payroll and pay imports only. Sales enters at `derive.ts:559-570` via `books.ts:25`, a different source key. |
| **Hiring 1,395,284.67 / 340,659.67 / 759,600.00 / 295,025.00** | `packages/demo-data/src/wpe-hiring.ts:321` (`budgetTotals`), wired `apps/web/src/demo/data/hiring.ts:53` | **Yes** | no import of `ledger/`, `sales/`, `taxreturns/` in the hiring chain |

**Caveat:** the trial balance sums sales journals, so trial-balance figures depend on sales. None of the six headline figures is a trial-balance figure.

**Re-proof rule:** each commit in §7.2 re-runs the unit tests listed in §6.3 (headline tests) and must leave these figures unchanged.

---

## 6. Tests and golden files whose expectation would change

### 6.1 Depend on the register (move when register code changes)

- `apps/web/tests/unit/taxreturns.test.ts:130-168` — CT workings. Profit = sales (`:136`), taxable = sales (`:137`), zero band 37,500,000n (`:138`), due date (`:140`), SBR revenue (`:148-157`), adjustment sales + 150,000 (`:156`). Uses `ctView([], …)` with empty journals, so it isolates the register. **Must be rewritten** under D1: journals must be supplied.
- `apps/web/e2e/golden/gm.golden.txt:73799-73835` and `hr.golden.txt:73533-73565` — CT page. 10,287,200.00 (`gm:73804`, `hr:73538`) changes label under D1; 10,316,660.00, 375,000.00, 9,941,660.00, 894,749.40 unchanged; 53,000.00 (`gm:73816`, `hr:73548`) becomes 10,340,200.00 only if the row is relabelled to show 4010 ledger income (decide in step 4).
- `golden-text.spec.ts` — golden writer and comparator (roles `hr`, `gm`); fails on any text change.

### 6.2 Depend on the ledger (move when posted journals change)

- `apps/web/tests/unit/taxreturns.test.ts:78-127` — VAT return boxes (250,000n, 25,000n, 225,000n at `:24-27`; due date `:13`). Read from sales documents today (`vat.ts:90-91`). **Move** under D2 (ledger read).
- `apps/web/e2e/demo-books.spec.ts:8, 32-75, 79-92, 96-98, 139, 172` — trial balance ties; 1310 32,375.00 (`:139`, `:8`, `:75`, `:172`) becomes 10,687,935.00; VAT Box 1 "50,000.00" and not "4,354,200.00" (`:96-98`) moves under D2.
- `apps/web/tests/unit/books-opening.test.ts:120-124` — 1310 = 32,375.00. **Must be updated** if register rows post to 1310. Lines `:186, 193-196, 225, 254-257` — opening and PR-0001 (`:193-196` unchanged).
- `apps/web/tests/unit/sales-reflect.test.ts:70, 118` — `:70` (`salesPostings(INITIAL) = []`) stays green because the register is a **separate source** (§7.2 step 2). `:118` asserts 1310 and 4010 postings; re-check.
- `apps/web/e2e/ledger-export.spec.ts:28-68` — export ties to TB; no figure. Re-run.
- `apps/web/e2e/ledger.spec.ts:29-60, 133` — pay-run journal (unaffected); row count 23 at `:133`, table UNVERIFIED.
- `apps/web/e2e/sales.spec.ts:79-85` — "debits equal credits" only. Re-run.
- Golden lines carrying 32,375.00 and 53,000.00 on statements, cash flow, hiroi, trial: `gm.golden.txt` 5787, 5827, 5834, 11432, 11444, 12805, 12827, 30694, 30734, 30741; `hr.golden.txt` 5772, 5811, 5817, 11326, 11337, 12667, 12689, 30943, 30982, 30988. **Move.** Sales aging `gm:62972` and `hr:62591` **stay**.
- `apps/web/tests/unit/ct-ledger.test.ts` and `apps/web/e2e/ct-ledger.spec.ts` — **do not exist** (checked). Create new ones under step 8 if wanted.
- Reports shard (`apps/web/e2e/shards.d/reports.json`) and any test counting income journals — UNVERIFIED (not opened).

### 6.3 Headline tests that must stay green

- `apps/web/tests/unit/ledger.test.ts` lines 71, 100-112, 134, 287, 308-310, 401 (the test expects 19 opening journals at `:74`; the register adds journals, so the count changes only if the register source is on by default — it is off until step 2 flips it).
- `apps/web/tests/unit/hiring.test.ts:349, 360`; the `2530000` hold tests; `e2e/demo-settlement.spec.ts`, `exit-settlement.spec.ts`, `pay-chain.spec.ts`.
- `packages/api/tests/helpers/report-cases.ts:115-222` — pay-run figures, no sales fixture; unaffected.

### 6.4 Do not change

- `packages/engine/tests/ledger-export.test.ts` (pure fixture, property test).
- `packages/api/tests/golden-db.test.ts`, `golden-pure.test.ts` (pay-run golden; `golden-pure.test.ts` not read in full, UNVERIFIED).
- `packages/api/tests/helpers/posting-cases.ts:84` ("Sales" is a department label).
- `packages/contract/src/examples-ledger-reports.ts:4, 65-70` (example payloads; no assertion found).

---

## 7. Decisions, build plan and risks

### 7.1 Decisions (made here, by standard practice; reasons given)

- **D1 — Tax income comes from the ledger only.** Reason: the tax profit should be computed from the books, which are the audit trail. Keeping `netSales` beside ledger income is the double count in §4.3. **Consequence:** `ct.ts` changes (§7.2 step 3); the CT line shows 4010 income, not a separate register line.
- **D2 — VAT output posts to 2310; the VAT return reads the ledger (2310 journals).** Reason: a VAT return must agree with the control account it is built from; reading sales documents lets the return and 2310 diverge silently. Today they agree numerically (Box 12 = 250,000 fils = 2310 = 2,500.00, verified). **Consequence:** the VAT return output for the register months becomes 370,860.00 (§4.2); tests `taxreturns.test.ts:24-27` and `demo-books.spec.ts:96-98` move. The sales module keeps its own VAT view for its screens.
- **D3 — Register rows post receivable and income now; cash only where a row is marked paid.** Reason: posting cash without evidence fabricates bank balances and breaks bank reconciliation. The register has no paid flag, so **no receipts post in this plan**; 1310 stays open at 10,687,935.00 for the demo. A future `paid` field with a receipt date and bank account would post Dr 1095 (mode S) / Cr 1310, same as `postings.ts:113-117`.
- **D4 — Source of truth and duplicates.** The sales module (documents with ids, receipts, voids) is the source of truth for every sale it holds. The register is a separate fee-income source for July–October 2026, posted under its own id prefix `auto:register:` with the series `SI`. Today the CT page already adds the register and the seeded 53,000.00 together, so the income figures are additive by existing product behaviour; this plan keeps that. **Duplicate exclusion:** (a) ids never collide (`auto:sales:` vs `auto:register:`); (b) a test asserts no sales-module invoice id and no register row id share a source document; (c) a test asserts the seeded invoices (`SEEDED_IDS`, `seed.ts:113-114`) post once. **Owner confirmation still needed:** that the register does not already include the seeded invoices (their dates, 2026-08-04 and 2026-09-02, fall inside the register's months). If it does, posting double-counts 53,000.00. This is the one risk the code cannot settle.
- **D5 — Split export and margin into their own income accounts.** Not adopted. It needs new chart accounts and is not needed to fix the problem.

### 7.2 Steps, each a small commit with its own test

Run `pnpm --filter @payroll/web test` (unit) and the named e2e specs after each step. Do not regenerate goldens until step 6.

1. **Pure mapping.** New `apps/web/src/taxreturns/sales-journals.ts`: map `SALES` to balanced journals (per §3.3; CN swapped). Test: net 10,287,200.00, VAT 368,360.00, gross 10,655,560.00; every journal balances; ids `auto:register:<SI id>`.
2. **Wire behind a flag, default off.** Add a `register` source to `booksPostings` (`books.ts:24-31`) and `buildLedger` (`derive.ts:310-343`). Test: flag off = today's values (`ledger.test.ts:74`, 19 journals); flag on = 4010 10,340,200.00, 1310 10,687,935.00, 2310 370,860.00, TB balances.
3. **Tax from ledger only (D1).** In `ct.ts`: remove the `netSales` read and the import at `:18`; `:106` no longer sets `sales`; `:110` becomes `profit = incomeTotal − expenseTotal`; `:111` becomes `revenue = incomeTotal`; `ctReadyFor` (`:131`) takes ledger income from the journals; `state.ts:77-79` passes the journals. Rewrite `taxreturns.test.ts:130-168` to supply journals. Test: with the flag on, profit = 1,031,666,000 (10,316,660.00) and taxable, bands and tax are unchanged. **Check first:** run it against the real journals (the probe in §2.2 is the template).
4. **Relabel the CT line.** `explain-ct.ts:119-124` and `words-en2.ts:32`, Arabic `words-ar*.ts`. Test: `pnpm i18n:ar-parity`, and golden text updated.
5. **VAT ledger read (D2).** `vat.ts` reads 2310 journals for output and the input account for input, instead of `saleDocs`. Test: VAT boxes tie to 2310 in the TB; `taxreturns.test.ts:24-27` and `demo-books.spec.ts:96-98` updated.
6. **Goldens and expected values.** Update `gm.golden.txt` and `hr.golden.txt` (lines in §6.2), `demo-books.spec.ts`, `books-opening.test.ts:120-124`. Use the process in `docs/verification/golden-regeneration-wave11.md`. Check every changed value by hand against §4.2 before commit.
7. **Remove the dead register read.** Keep `sales.ts` rows as the mapping source; delete `netSales` and unused exports. Test: `pnpm typecheck`; `netSales` has no importers.
8. **Add missing CT tests.** `ct-ledger.test.ts` and an e2e spec do not exist; add them with the new behaviour. Test: pass.

### 7.3 Risks

- **Double count** if step 3 is skipped: profit 20,603,860.00 (§4.3).
- **Seeded invoices inside the register's months** (D4): if the register already includes them, posting adds 53,000.00 twice. **Owner to confirm.**
- **VAT split** between 2310 and the VAT return if D2 is only half done (step 5 before step 3 is a broken state).
- **Receivables inflation**: 1310 becomes 10,687,935.00 with no receipts; aged-receivables pages then disagree with the TB unless D3's `paid` field lands.
- **Golden churn**: about 24 golden lines plus several specs change. Hand-check each one.
- **Not verified here:** the VAT box-to-period mapping; cash-flow layout; bank book location; reports shard; `payroll.ts` exact lines; the settlement math; the full CT golden row list beyond the lines cited.

---

## 8. What was verified and what was not

| Item | Status |
|---|---|
| Register net 10,287,200.00, VAT 368,360.00, gross 10,655,560.00 | **Verified (run)**, probe |
| Demo ledger: 4010 53,000.00; 1310 32,375.00; 2310 2,500.00; cash 1095 17,875.00; expenses 23,540.00 | **Verified (run)**, probe over the untouched demo story |
| Ledger net 29,460.00 | **Verified (run)**, probe (was derived before) |
| CT profit 10,316,660.00 = register + ledger − expenses | **Verified (run)**, probe for the ledger part; register part from the first probe |
| Double count (20,603,860.00) and the fix (10,316,660.00) | **Derived** from verified inputs |
| 10,316,660 / 375,000 / 894,749.40 / 9,941,660 are CT values | Verified by reading `ct.ts`, `corporate-tax.ts`, `ct-pack.ts` and golden |
| Only `ct.ts` imports the register | Verified by grep |
| VAT return reads sales documents | Verified by reading `vat.ts:90-98`, `books.ts:92-95` |
| Headline figures independent of the register | Verified by reading producer chains (not executed) |
| Existing unit tests (taxreturns, ledger, books-opening, sales-reflect) | **Run: 4 files, 82 tests, all pass** |
| `ct-ledger.test.ts` | Does not exist; not run |
| 53,000.00 on the CT golden is 4010 income | **Verified (run)**; the earlier "5430" reading was wrong |
| Bank book location; cash-flow layout; VAT box-to-period mapping; reports shard | **UNVERIFIED** |
| Whether the register includes the seeded invoices | **UNVERIFIED**; owner to confirm (D4) |
| No product code changed | Confirmed: only `docs/plans/sales-register-into-ledger.md` changed |
