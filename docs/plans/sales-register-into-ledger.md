# Plan: post the sales register into the ledger

Branch: `claude/s3-sales-ledger-plan` (from `claude/integration-s2`, HEAD 04efb9f3).
Scope: investigation and plan only. No product code changed.
Problem source: `docs/verification/claude-s2-tax-ledger-2026-12-01.md` on `claude/s2-tax-ledger`, section "Parked".

Verification key used below:
- **Verified by reading code** — file:line cited.
- **Verified by running code** — the sales register was executed with `tsx` (probe, removed afterwards). Its output is quoted.
- **Computed by hand from seed code** — arithmetic on fixed seed values; not executed.
- **UNVERIFIED** — could not confirm; reason given.

No unit tests were run for this document. The register probe above is the only code executed.

---

## 0. Summary

1. The register (`apps/web/src/taxreturns/sales.ts`) is a fixed, fictional list of 17 rows. It is **not** the sales module's invoices. It has no invoice ids, no receipts, and no link to `apps/web/src/sales/`.
2. Its only consumer is the corporate tax page (`apps/web/src/taxreturns/ct.ts:106`). It is not read by the ledger, trial balance, VAT return, or bank.
3. **The decisive design risk:** the corporate tax profit already adds register sales *and* ledger income (`ct.ts:106-110`). Posting the register into the ledger without changing `ct.ts` double-counts it. The correct design is: post the register as journals, and make the tax page read income from the ledger only.
4. Under that design, the corporate tax profit (10,316,660.00) does **not** move. Only the presentation of the sales line changes. The trial balance, P&L, balance sheet, and VAT return change (see §4). This rests on one derived figure (ledger net 29,460.00), which is **UNVERIFIED** (§4.1).
5. **Open decision (owner):** the VAT return reads the sales module, not the register (`vat.ts:90-98`). Posting register VAT to 2310 would break the tie between VAT return and 2310 unless the VAT return also reads the register, which changes VAT Box figures and breaks `demo-books.spec.ts:96-98`. See §7, decision D2.

---

## 1. Where the sales register data lives and how its totals are computed

### 1.1 Source

- `apps/web/src/taxreturns/sales.ts`, 74 lines. Only file holding register data.
- Months held: `SALE_MONTHS = ["2026-07","2026-08","2026-09","2026-10"]` (`sales.ts:29-30`).
- Monthly rows, amounts in fils (`sales.ts:33-39`):

| Row | Treatment | Emirate | Monthly base (fils) |
|---|---|---|---|
| `fees-az` | standard | AZ | 145,000,000 |
| `fees-du` | standard | DU | 38,000,000 |
| `export` | zero-rated | — | 12,000,000 |
| `margin` | exempt | — | 61,000,000 |

- Monthly movement `STEP = [0, 1,250,000, -830,000, 2,140,000]` (`sales.ts:42`). Applied only to the two standard rows (`sales.ts:49`: `k < 2 ? STEP[i] : 0`).
- Row build: `monthRows` (`sales.ts:47-54`). Invoice date is `${month}-25`; id `SI-YYYYMM-k`.
- VAT: `vatOf` = `round(net / 20)` (5%) on standard rows only (`sales.ts:44-45`).
- One credit note `CN-202608-1`: 2026-08-12, DU, standard, net 400,000 fils, VAT 20,000 (`sales.ts:57-59`). Credit notes carry positive figures and are subtracted (`sales.ts:70-74`).
- Sorted by date then id (`sales.ts:61-64`). 17 rows total.

### 1.2 Functions

- `salesIn(from, to)` — rows with `date` in `[from, to]` (`sales.ts:67-68`).
- `netSales(from, to)` — sum of net, credit notes subtracted (`sales.ts:71-74`).

### 1.3 The figures in the brief

**Probe output (executed):** `npx tsx` over `SALES`, `salesIn("2026-07-01","2026-12-31")` and `netSales`:

```
all { net: 1028720000, vat: 36836000, gross: 1065556000, rows: 17 }
```

(Probe file written to `apps/web/src/taxreturns/__probe.ts`, run, then deleted. Working tree clean afterwards.)

| Figure in the brief | Meaning in code | Value | Status |
|---|---|---|---|
| **10,287,200.00** | `netSales` for the whole register, credit note subtracted; = `ct.sales` "Fee income, sales register (net of VAT)" | 1,028,720,000 fils | Verified by running code and by hand (1,024,000,000 base + 5,120,000 STEP − 400,000 CN). |
| **VAT on the register** | Sum of row `vat` less CN VAT | 36,836,000 fils = **368,360.00** | Verified by running code. **Not read by any screen** (see §1.5). |
| **Gross (net + VAT)** | Not shown anywhere; derived | 1,065,556,000 fils = **10,655,560.00** | Verified by running code. |
| **10,316,660.00** | Corporate tax "Accounting profit to date" = `sales + incomeTotal − expenseTotal` (`ct.ts:110`); golden `gm.golden.txt:73805`, `hr.golden.txt:73539` | — | Not a register total. It is register sales plus ledger income minus ledger expense. |
| **375,000.00** | "Zero band portion" = `min(taxable, zeroBandUpperFils)` (`corporate-tax.ts:101`), with upper 37,500,000 fils (`ct-pack.ts:19`); golden `gm.golden.txt:73811` | — | Not a register total. It equals the AED 375,000 zero band, a coincidence with the VAT registration threshold. |
| **894,749.40** | "Tax before relief" = `mulDiv(main, 900bps)` (`corporate-tax.ts:104`, `ct-pack.ts:24`); golden `gm.golden.txt:73818` | — | Check: 9,941,660.00 × 9% = 894,749.40 (hand computed). |
| **9,941,660.00** | "Main band portion" = taxable − zero band (`corporate-tax.ts:102`); golden `gm.golden.txt:73819` | — | Check: 10,316,660.00 − 375,000.00 = 9,941,660.00. |

The four CT figures are downstream of the register and the ledger together. The register contributes only its net 10,287,200.00 to the tax path.

### 1.4 Consumers of the register (grep: `netSales|salesIn|SALES|taxreturns/sales`)

Agent review plus reading. The only importer is:

- `apps/web/src/taxreturns/ct.ts:18` — imports `netSales`.
- `ct.ts:106` — `sales = netSales(period.start, asOf)` inside `ctView`.
- `ct.ts:110` — `profit = sales + incomeTotal − expenseTotal`.
- `ct.ts:111` — revenue = `sales + incomeTotal`.
- `ct.ts:131` — `ctReadyFor` uses `netSales` for the small-business-relief revenue test. Consumed by `apps/web/src/taxreturns/state.ts:77-79`.
- Screen: `CtPage.tsx:82` calls `ctView`. The "Fee income, sales register" row is built in `explain-ct.ts:119-124`; profit steps in `explain-ct.ts:63-72`.

No VAT, ledger, trial balance, bank, or statement code imports the register. `vat.ts` does not import `sales.ts`.

### 1.5 The register's VAT is unused

`sales.ts:52` and `sales.ts:44-45` produce a VAT per row. No consumer reads it. The VAT return reads the sales module's documents instead (§2.3). This is the root of decision D2.

---

## 2. How the ledger is seeded and where income, receivables, output VAT and bank come from

### 2.1 Files that build the books

| Stage | File : line | Role |
|---|---|---|
| Live journals | `apps/web/src/ledger/books.ts:24-31` | `booksPostings` = `salesPostings` + stock + assets + pos + purchase |
| Demo opening | `apps/web/src/ledger/books.ts:78-85` | `openingPostings` = `salesOpening` (line 80) + supplier, stock, assets, purchase openings |
| Feed into ledger | `apps/web/src/ledger/sources.ts:103-104` | passes `books` and `opening` to `buildLedger` |
| Ledger assembly | `apps/web/src/ledger/derive.ts:310-343` (`buildLedger`) | opening first (loop 328-338, series `OB` at 209), then pay-run, then books |
| Pay-run journal | `apps/web/src/ledger/derive.ts:345-372`; `PAY_RULE` `matrix.ts:117`; series `PR` | Built separately from sales |
| Trial balance | `apps/web/src/ledger/derive.ts:645-647` (`trialOf` → `buildTrialBalance`) | Sums all journals including sales (`SI` series, `derive.ts:208`) |
| Trial balance page | `apps/web/src/ledger/TrialPage.tsx:6,19` | |
| Statements (P&L, BS, cash flow) | `apps/web/src/books/statements/useStatements.ts:43-44` | Read `api.ledger.journals`; hold no figures of their own |
| Account chart | `apps/web/src/ledger/accounts.ts` | 1310 at 99-100; 2310 at 143-144; 4010 at 163-164; 1010 at 57-58; 1095 at 65-69; 3090 opening equity 158-162; `cashAccount` 317-318 |
| Tenant mode | `apps/web/src/ledger/sources.ts:42-43` | sector `sme` → mode B (cash 1010), otherwise S (cash 1095) |
| VAT return | `apps/web/src/taxreturns/VatPage.tsx:115` → `taxreturns/vat.ts:156-170` (`vatView`) → `saleDocs` `vat.ts:90-98` → `ledger/books.ts:92-95` (`salesTaxDocs`) → `sales/postings.ts:143-166` (`salesTaxRows`) | Reads **sales documents**, not journal account 2310. The comment at `vat.ts:33` says the VAT return ties to 2310; the code reads sales rows. |
| Corporate tax | `taxreturns/CtPage.tsx:82` → `taxreturns/ct.ts:102-119` (`ctView`); `sumsOf` `ct.ts:57-78` reads ledger journals; register at `ct.ts:106` | |
| Bank book | — | **UNVERIFIED.** No screen found that builds a bank book from 1010/1095. Cash is visible only via the trial balance and statements. |

### 2.2 Seed of the sales module (the 53,000.00 / 32,375.00 / 2,500.00 source)

All in `apps/web/src/sales/`:

- Seeded invoices `seed.ts:70-82`: INV-0001 1,250,000; INV-0002 1,350,000; INV-0003 2,700,000; INV-0004 700,000 fils (net).
- Seeded void CN-0001 `seed.ts:85-89`, net 700,000.
- Seeded receipts `seed.ts:91-98`: rcpt-s1 1,312,500; rcpt-s2 1,000,000.
- `SEED_STATEMENT` `seed.ts:100-105` posts no journal; used only for matching (`match.ts:33`, `world.ts:53`).
- `SEEDED_IDS` `seed.ts:113-114`: inv-s1..s4, rcpt-s1, rcpt-s2.
- Opening postings `postings.ts:93-119` (`salesOpening`): untouched seeded invoices (98-104), seeded credit note (105-109), all seeded receipts (111-117).
- Live postings `postings.ts:55-82` (`postingsOf`): skips seeded invoices unless a demo step touches them (`postings.ts:62`, `touchedOf` 51-53). Receipt loop 74-80 reads demo receipts only.
- Hard-coded accounts `postings.ts:10-12`: `RECEIVABLES 1310`, `SALES 4010`, `OUTPUT_VAT 2310`.
- Issue journal `postings.ts:22-27`: Dr 1310 total, Cr 4010 net, Cr 2310 VAT (zero VAT line omitted).

**Computed by hand from seed code (agent review):**

| Account | Demo opening value | Fils | Derivation |
|---|---|---|---|
| 4010 Sales income | **53,000.00** | 5,300,000 | 1,250,000 + 1,350,000 + 2,700,000 + 700,000 − 700,000 (CN) |
| 1310 Receivables | **32,375.00** | 3,237,500 | 6,285,000 issued − 735,000 CN − 2,312,500 receipts |
| 2310 Output VAT | **2,500.00** | 250,000 | Seeded line VAT less CN VAT. **UNVERIFIED**: per-line rate taken as 5% (`sales/vat.ts:32-46`, `vatRatesOn` not opened). |
| Cash (1010 or 1095) | 23,125.00 from receipts | 2,312,500 | Receipts post Dr cash (`postings.ts:113-117`). Other cash movements from other modules: **UNVERIFIED** total. |

- Test evidence: `apps/web/tests/unit/books-opening.test.ts:120-124` asserts 1310 = 32,375.00; `:186` comment on 53,000.00; `sales-reflect.test.ts:70` expects `salesPostings(INITIAL) = []`.
- The 53,000.00 is **computed**, not a literal: no `53,000` or `5300000` in `src`.
- Edge case **UNVERIFIED**: a seeded void on an invoice that a demo step touches posts nowhere (`postings.ts:67-68` needs `p.voids`; `salesOpening` skips touched invoices at `:99`).

### 2.3 Where the register sits relative to the books

The register and the sales module are **two datasets**. The register's July rows are AED 1.45m of AZ fees; the seeded invoices total about AED 0.06m net. Nothing links them.

- The ledger never reads the register.
- The corporate tax page adds the register to ledger income (`ct.ts:106-110`).
- So today the tax profit's "sales" is the register, while the ledger income is 53,000.00. That is the 10,234,200.00 on-screen difference in the Parked note.

---

## 3. Standard double entry (per period) and chart accounts

### 3.1 Sales invoice (issue) — existing module pattern

Per `postings.ts:22-27`:

| Line | Account | Dr | Cr |
|---|---|---|---|
| 1 | 1310 Trade receivables | gross (net + VAT) | |
| 2 | 4010 Sales income | | net |
| 3 | 2310 Output VAT | | VAT (omitted if zero) |

### 3.2 Receipt

`postings.ts:113-117`: Dr cash account (1010 if mode B, 1095 if mode S, `accounts.ts:317-318`), Cr 1310.

### 3.3 Proposed: register row → journal

Each register row is treated as a supply invoice in the period of its date (the 25th of the month). Credit notes swap sides (as `swapped` at `postings.ts:29-30`).

| Register row | Net | VAT | Dr 1310 gross | Cr 4010 net | Cr 2310 VAT |
|---|---|---|---|---|---|
| Per month: AZ + DU standard | net | VAT | net + VAT | net | VAT |
| Per month: export zero-rated | 12,000,000 | 0 | 12,000,000 | 12,000,000 | (none) |
| Per month: margin exempt | 61,000,000 | 0 | 61,000,000 | 61,000,000 | (none) |
| CN-202608-1 | 400,000 | 20,000 | (swapped) Cr 1310 420,000 | Dr 4010 400,000 | Dr 2310 20,000 |

Register receipts: **none exist** in the register (`sales.ts` has no payment data). So no cash entry is posted for register rows. Each register row becomes a receivable that stays open until a receipt is recorded. This is a major design point (D3).

### 3.4 Chart accounts

- **Exist:** 1310 (`accounts.ts:99-100`), 4010 (`163-164`), 2310 (`143-144`), 1010/1095 (`57-58`, `65-69`).
- **Missing:** none for income or VAT. The register has one revenue line type (fee income) and one tax treatment rule. Zero-rated and exempt supplies go to 4010 like standard supplies; the module already uses one revenue account (`postings.ts:25` comment: "One revenue account today"). **Option:** split export (zero-rated) and margin (exempt) into their own income accounts. That needs new chart accounts and is not required for this plan.

---

## 4. Every figure that would change if the register were posted

Assumption for "expected new value": the register is posted as journals via §3.3, **and** `ct.ts` takes income from the ledger only (decision D1). Values are the arithmetic the change implies; none has been run.

### 4.1 The derived ledger net

The Parked note and golden imply: taxable profit 10,316,660.00 = register 10,287,200.00 + ledger net. So ledger net = **29,460.00** = income 53,000.00 − expense 23,540.00. Source: golden only (`gm.golden.txt:73805`). The 23,540.00 expense is **UNVERIFIED** (the CT golden "How this is worked out" list, `gm.golden.txt` ~73850–73880, was not fully read to confirm). If the 29,460.00 is wrong, every "expected" CT value below moves, and the design must be re-proved.

### 4.2 Table

| Page / figure | Current | Expected after posting (D1 design) | Basis |
|---|---|---|---|
| **Trial balance: 4010 Sales** | 53,000.00 | **10,340,200.00** | 53,000 + 10,287,200 (`derive.ts:645`; register net) |
| **Trial balance: 1310 Receivables** | 32,375.00 | **10,687,935.00** | 32,375 + 10,655,560 gross (no receipts) |
| **Trial balance: 2310 Output VAT** | 2,500.00 (UNVERIFIED, §2.2) | **370,860.00** | 2,500 + 368,360 |
| **Trial balance: cash** | 23,125.00 from receipts (plus other modules, UNVERIFIED) | unchanged | no receipts for register rows |
| **Trial balance total** | balances | still balances | every register row is Dr = Cr |
| **P&L: income** | 53,000.00 | 10,340,200.00 | as 4010 |
| **P&L: profit (ledger)** | 29,460.00 (derived) | **10,316,660.00** | 10,340,200 − 23,540 (§4.1) |
| **Balance sheet: receivables** | 32,375.00 | 10,687,935.00 | as 1310 |
| **Balance sheet: output VAT liability** | 2,500.00 | 370,860.00 | as 2310 |
| **Balance sheet: equity / retained result** | includes 29,460.00 | includes 10,316,660.00 | P&L flows to equity |
| **Cash flow** | net change in cash unchanged | net change unchanged; operating lines move (receivables increase, profit increase) | UNVERIFIED layout; no cash moved |
| **VAT return** | Boxes from sales module (demo-books.spec:96-98 expects Box 1 containing "50,000.00") | **unchanged** if VAT still reads sales docs (D2 = keep); **changes** if D2 = VAT reads register | `vat.ts:90-98` |
| **Bank reconciliation / bank book** | no bank book found (UNVERIFIED) | unchanged | no cash movement |
| **Corporate tax page: "Fee income, sales register"** | 10,287,200.00 | row removed or relabelled to "Fee income, ledger"; value 10,287,200.00 comes from 4010 | `ct.ts:106` |
| **CT: accounting profit** | 10,316,660.00 | **10,316,660.00 (unchanged)** | §4.1; `ct.ts:110` |
| **CT: taxable income** | 10,316,660.00 | 10,316,660.00 | no adjustments |
| **CT: zero band portion** | 375,000.00 | 375,000.00 | `corporate-tax.ts:101` |
| **CT: main band portion** | 9,941,660.00 | 9,941,660.00 | `corporate-tax.ts:102` |
| **CT: tax before relief** | 894,749.40 | 894,749.40 | `corporate-tax.ts:104` |
| **CT: SBR revenue test** | netSales | ledger income 10,340,200.00 (same test outcome; threshold not re-read, UNVERIFIED) | `ct.ts:131` |
| **Dashboards / desk pages** (`#/desk/cashflow`, `#/desk/hiroi`, `#/books/statements`, `#/ledger/trial`) | 32,375.00 / 53,000.00 on screen | move as the TB/P&L/BS above | golden `gm.golden.txt:5827-5834`, `11444`, `12827`, `30734-30741` |
| **Sales aging** (`#/sales/aging`) | 32,375.00 | **unchanged** unless register rows also create sales-module invoices (not proposed) | `gm.golden.txt:62972` |
| **Sales invoice journal screens** | seeded invoices | unchanged | `postings.ts` untouched |
| **Pay-run journal PR-0001** | 938,680.94 | unchanged | separate source (§5) |

Two notes:
- The 53,000.00 on `gm.golden.txt:73816` (CT page) is probably the 5430 Training expense, not income (agent review; **UNVERIFIED**). The golden does not print row labels. Confirm before writing any expected value.
- Under design D1 the CT figures are unchanged, but a naïve posting **without** the `ct.ts` change gives profit **10,316,660 + 10,287,200 = 20,603,860.00** and taxable/tax values roughly doubled. Shown here as the risk to avoid.

---

## 5. Headline figures that must NOT move, and proof

Method: each figure's producer traced by reading code (agent review, not executed). Proof of independence = no path from the producer to `taxreturns/sales.ts`, `sales/postings.ts` postings, or `salesOpening`.

| Figure | Producer | Independent? | Proof (file:line) |
|---|---|---|---|
| **Net 933,730.94** (93373094 fils) | `packages/demo-data/src/selectors.ts:59-78` `headlineTotals`, line 65 reads `c.payRun.totals` | **Yes** | Chain: `buildPayRun` (`packages/demo-data/src/payroll.ts`, line UNVERIFIED) → `slipOf` → `calculatePayslip` (`@payroll/engine`) → `totalsOf`. No import of sales or taxreturns. |
| **Gross 938,680.94** (93868094 fils) | same, line 65 | **Yes** | same chain |
| **File 908,430.94** (90843094) with **25,300.00 held** (2530000) | File = `c.sif.total` (`selectors.ts:70`); SIF in `packages/demo-data/src/sif.ts:42` imports only `@payroll/wps` and calendar/types. Held = slips without IBAN (`payroll.ts` slipOf). | **Yes** | `apps/web/src/payfx/hold.ts:49-52`, `selpay.ts:65` move amounts between file and held, but read no sales data. |
| **Oct vs Sep −19,669.06** (−1966906) | `run.totals.net − run.prev.net`; prev from `packages/demo-data/src/pay.ts:191, 249`; back pay `payroll.ts` `backPayOf` | **Yes** (prev-run chain only partly traced) | consumers `apps/web/src/home/MakeUp.tsx:39`, `reports/more/Brief.tsx:56` |
| **Leaver 191,702.27** (19170227) | `packages/demo-data/src/settlement.ts` `settlementOf`; `selectors.ts:71-72` sums `x.result.total` | **Yes** (settlement math not read: UNVERIFIED in detail) | Settlement journal built in `apps/web/src/ledger/derive.ts:377-387` from `pay.settlements`, not from books. |
| **PR-0001 journal 938,680.94** (93868094) | `apps/web/src/ledger/derive.ts:345-372` (`buildLedger`, `runId "auto:pay-run:<run>"`); `PAY_RULE` `matrix.ts:117`; lines from `sources.ts:61` `payLinesOf` ← `sources.ts:87` `ExtrasSource.journal` ← `apps/web/src/demo/data/payroll-extras.ts:72-77` ← `packages/demo-data/src/wpe-payroll-extras.ts:159` | **Yes** | Imports only payroll and pay modules. Sales journals enter at `derive.ts:559-570` via `books.ts:25`, a different source key. Merged into one list only inside `buildLedger`. Sales journals use series `SI` (`derive.ts:208`). |
| **Hiring totals 1,395,284.67 / 340,659.67 / 759,600.00 / 295,025.00** | `packages/demo-data/src/wpe-hiring.ts:321` `budgetTotals` (pure sum); wired at `apps/web/src/demo/data/hiring.ts:53`; rows `apps/web/src/people/hiring/model.ts:426` | **Yes** | No import of `ledger/`, `sales/`, `taxreturns/`, or budgets/actuals in the hiring chain. |

**Caveat for the ledger:** the trial balance (`derive.ts:645`) sums sales journals, so any *trial-balance* figure depends on sales. None of the six headline figures above is a trial-balance figure. The pay-run journal (PR-0001) is unaffected because it is a separate source.

**Test protection in the build:** each headline figure must be re-asserted after every commit in §6 (the list in §6.2 names the tests). A commit that moves one of them is a failure.

---

## 6. Tests and golden files whose expectation would change

### 6.1 Tests that depend on the register (move when register code changes)

- `apps/web/tests/unit/taxreturns.test.ts:130-168` — corporate tax workings. Asserts profit = sales (`:136`), taxable = sales (`:137`), zero band 37,500,000n (`:138`), due date (`:140`), SBR revenue test (`:148-157`), adjustment sales + 150,000 (`:156`). Uses `ctView([], …)` with empty journals, so it isolates the register. **Must be rewritten** under D1 (journals must be supplied).
- `apps/web/e2e/golden/gm.golden.txt:73799-73835` and `hr.golden.txt:73533-73565` — CT page: 10,287,200.00 (`gm:73804`, `hr:73538`), 10,316,660.00 (`gm:73805`, `hr:73539`), 375,000.00, 9,941,660.00, 894,749.40, and the 53,000.00 row at `gm:73816`/`hr:73548`. The 10,287,200.00 row label changes under D1.
- `golden-text.spec.ts` — golden writer/comparator for roles `hr` and `gm`. Fails on any route-text change.

### 6.2 Tests that depend on the ledger (move when posted journals change)

- `apps/web/tests/unit/taxreturns.test.ts:78-127` — VAT return boxes (250,000n, 25,000n, 225,000n at `:24-27`; due date `2026-10-28` at `:13`). Read from sales documents (`vat.ts:90-91`). Unchanged under D2 = keep.
- `apps/web/e2e/demo-books.spec.ts:8, 32-75, 79-92, 96-98, 139, 172` — trial balance ties; receivables 32,375.00 (`:139`, `:8`, `:75`, `:172`); VAT Box 1 must contain "50,000.00" and not "4,354,200.00" (`:96-98`). **Trial balance and receivables lines change** under D1; VAT lines change only under D2 = register.
- `apps/web/tests/unit/books-opening.test.ts:120-124` — aged receivables = 1310 = 32,375.00. Unchanged if the register is **not** on the aged-receivable ledger; **changes** if register rows post to 1310 (they do under §3.3). Must be updated.
- `apps/web/tests/unit/books-opening.test.ts:186, 193-196, 225, 254-257` — opening and trial balance; `:193-196` asserts PR-0001 added unchanged.
- `apps/web/tests/unit/sales-reflect.test.ts:70, 118` — `salesPostings(INITIAL) = []` (`:70`) changes only if the register feeds `salesPostings`. The design (§3.3) adds a **separate** register source, so `:70` stays. `:118` asserts postings for 1310 and 4010; check after change.
- `apps/web/e2e/ledger-export.spec.ts:28-68` — export ties to trial balance; no figure asserted. Should stay green; re-run.
- `apps/web/e2e/ledger.spec.ts:29-60, 133` — pay-run journal (unaffected); row count 23 at `:133` (table **UNVERIFIED**).
- `apps/web/e2e/sales.spec.ts:79-85` — journal "debits equal credits" only. Should stay green.
- `apps/web/e2e/golden/gm.golden.txt` lines 5787, 5827, 5834, 11432, 11444, 12805, 12827, 30694, 30734, 30741, 62963, 62972; `hr.golden.txt` lines 5772, 5811, 5817, 11326, 11337, 12667, 12689, 30943, 30982, 30988, 62583, 62591. These carry 32,375.00 and 53,000.00 on statements, cash flow, hiroi, trial, sales aging. **Move** where they show 1310 or 4010 or P&L (statements, cashflow, hiroi, trial); **stay** on sales aging (`:62972`, `:62591`).
- `apps/web/tests/unit/ct-ledger.test.ts` and `apps/web/e2e/ct-ledger.spec.ts` — **do not exist** in this repo (checked; the Parked note is wrong here). Must be recreated as new tests if wanted.
- `apps/web/e2e/ledger.spec.ts`, `reports` shard, and any test counting income journals — **UNVERIFIED** full list; the reports shard (`apps/web/e2e/shards.d/reports.json`) was not opened.

### 6.3 Tests that do NOT change

- `packages/engine/tests/ledger-export.test.ts` — pure fixture, property test ties export to trial balance. No sales figure.
- `packages/api/tests/helpers/report-cases.ts:115-222` — trial balance 938,680.94 and 933,730.94, P&L, balance sheet, cash, all from the pay run. No sales fixture. Unaffected.
- `packages/api/tests/helpers/posting-cases.ts:84` — "Sales" is a department label.
- `packages/api/tests/golden-db.test.ts`, `golden-pure.test.ts` — pay-run golden only (`golden-pure.test.ts` not read in full: **UNVERIFIED**).
- `packages/contract/src/examples-ledger-reports.ts:4, 65-70` — example payloads (138,680.94, 700,000.00), no assertion found.
- All headline tests in §5 (`ledger.test.ts` lines 71, 100-112, 134, 287, 308-310, 401; `hiring.test.ts:349, 360`; the `2530000` hold tests; `e2e/demo-settlement.spec.ts`, `exit-settlement.spec.ts`, `pay-chain.spec.ts`).

---

## 7. Build plan, risks and decisions

### 7.1 Decisions the owner must make first

- **D1 — Double count (recommend: yes).** Tax income comes from the ledger only. `ct.ts:106` stops reading `netSales` for profit; the register row is removed or relabelled. Without this, profit doubles (§4.2 note).
- **D2 — VAT source (recommend: the VAT return keeps reading sales documents, and the register VAT is posted to 2310 only if the VAT return reads the same rows).** Otherwise 2310 (370,860.00) and the VAT return (sales docs) diverge. Either both read the register, or the register is kept out of 2310 and the VAT return. Both options need a test. *Note:* making the VAT return read the register changes Box 1 and breaks `demo-books.spec.ts:96-98`.
- **D3 — Receipts for register rows (recommend: none posted now).** The register has no payment data, so 1310 grows by 10,655,560.00 and stays open. Aged receivables would then be wrong for the demo. Alternative: a register-receipts file. Owner decision.
- **D4 — Is the register meant to include the seeded invoices?** Unknown (**UNVERIFIED**). If yes, posting them doubles the 53,000.00. Owner to confirm the register is separate from the sales module.
- **D5 — Split income accounts for export and margin.** Optional. Not needed for the headline problem.

### 7.2 Steps, each a small commit with its own test

Each commit must keep §5 headline tests green. Run `pnpm --filter @payroll/web test` (unit) and the named e2e spec. Do not regenerate goldens until step 6.

1. **Pure register-to-journal mapping.** New `apps/web/src/taxreturns/sales-journals.ts`: map `SALES` to balanced journals (Dr 1310 gross, Cr 4010 net, Cr 2310 VAT; CN swapped). Test: totals 10,287,200.00 net, 368,360.00 VAT, 10,655,560.00 gross; every journal balances; id `reg:<SI id>`. No wiring yet.
2. **Wire into the books, behind a flag.** Add a `register` source to `booksPostings` (`books.ts:24-31`) and `buildLedger` (`derive.ts:310-343`), ids `auto:register:<id>`, series `SI`. Test: trial balance balances; 4010 = 10,340,200.00; 1310 = 10,687,935.00 (with flag on); flag off = today's values. Headline §5 tests unchanged.
3. **Move CT profit to ledger income (D1).** `ct.ts:106-111` take income from `incomeTotal` only; `ctReadyFor` (`ct.ts:131`) uses ledger income. Rewrite `taxreturns.test.ts:130-168` to supply journals. Test: profit stays 10,316,660.00 (requires 4.1 ledger net to hold — **check this first with the real journals**).
4. **Relabel the CT row.** `explain-ct.ts:119-124` and `words-en2.ts:32` (and Arabic `words-ar*.ts`). Test: i18n parity script (`pnpm i18n:ar-parity`).
5. **VAT tie (D2).** Either make `saleDocs` read the register too, or leave 2310 out of the register. Test: VAT boxes tie to 2310 in the trial balance; `demo-books.spec.ts:96-98` updated only if D2 = register.
6. **Regenerate goldens and expected values.** Update `apps/web/e2e/golden/gm.golden.txt` and `hr.golden.txt` (lines in §6.2), `demo-books.spec.ts`, `books-opening.test.ts:120-124`. Follow the process in `docs/verification/golden-regeneration-wave11.md`. Each changed value is checked by hand against §4.2 before commit.
7. **Remove dead register read.** Once 3 and 5 are in, delete unused exports in `taxreturns/sales.ts` (keep rows as the mapping source). Test: `pnpm typecheck`; no importer of `netSales` left except the mapping.
8. **Add the missing CT tests.** `ct-ledger.test.ts` and the Playwright spec do not exist; add them with the new behaviour. Test: they pass.

### 7.3 Risks

- **Double count** if step 3 is skipped (profit 20,603,860.00).
- **VAT split** between 2310 and the VAT return if D2 is unresolved.
- **Receivables inflation**: 1310 becomes 10.69m with no receipts; aged-receivables pages and the sales aging golden would disagree with the trial balance unless D3 is settled.
- **The 29,460.00 ledger net** (§4.1) is derived from a golden and the 23,540.00 expense is **UNVERIFIED**. If wrong, the CT "unchanged" claim is false. Step 3 starts with a check.
- **Golden churn**: about 24 golden lines plus several specs change. Regeneration can hide a real regression; hand check each one.
- **Not verified here**: no test run beyond the register probe; no e2e run; bank book location; cash flow layout; 2310 seed value; reports shard; `packages/demo-data/src/payroll.ts` exact lines.

---

## 8. What was verified and what was not

| Item | Status |
|---|---|
| Register totals 10,287,200.00 net, 368,360.00 VAT, 10,655,560.00 gross | Verified by running code (probe) |
| 10,316,660 / 375,000 / 894,749.40 / 9,941,660 are CT values, not register totals | Verified by reading `ct.ts`, `corporate-tax.ts`, `ct-pack.ts` and golden |
| Only `ct.ts` imports the register | Verified by reading (grep) |
| VAT return reads sales docs, not 2310 | Verified by reading `vat.ts:90-98`, `books.ts:92-95` |
| 4010 = 53,000.00; 1310 = 32,375.00 | Computed by hand from seed code; existing test asserts 1310 (`books-opening.test.ts:120-124`) |
| 2310 = 2,500.00 | Computed by hand; **UNVERIFIED** (VAT rate per line) |
| Headline figures independent of register | Verified by reading the producer chains (no executed test) |
| Ledger net 29,460.00; expense 23,540.00 | Derived from golden; **UNVERIFIED** |
| 53,000.00 on CT golden row is an expense | **UNVERIFIED** (probable) |
| Bank book location | **UNVERIFIED** |
| `ct-ledger.test.ts` / `ct-ledger.spec.ts` | Do not exist |
| Unit tests run | **None** for this document |
