# Commercial modules contract: CRM and sales, purchase, inventory, finance wiring

> SUPERSEDED IN PART by LEDGER 24dm (owner ruling, 30 Nov 2026): this repo is
> the MASTER with every module built and ON. There are no packs, editions or
> module switches. A client copy is made by duplicating the repository and
> deleting what the client did not buy (scripts/remove-module.mjs). Rule 8,
> section 3 and sections 4 and 5 below are replaced by section 6. Rules 1 to
> 7, 9 and 10 stand and are what make deletion safe.

Status: binding for tasks 16 to 18 of docs/BUILD-BRIEFS.md (LEDGER 24dk).
Owner intent (30 Nov 2026): MubinFlow is sold module by module, as Zoho and
Odoo are. A client may take HR and payroll only, or add finance, CRM and
sales, purchase and inventory. Whatever is removed, everything left must
work and finance must stay wired. A new client is a pack (configuration),
not a rewrite.

## 1. The rules every commercial module follows
1. ONE-WAY DEPENDENCY. `ledger`, `payables`, `recon`, `reports`, `shell`
   and every core module never import `crm`, `sales`, `purchase`, `stock`.
   Optional modules import core and each other only through a PORT (3).
   A unit test (import boundary) fails the build on a violation.
2. MASTERS LIVE WHERE THEY SURVIVE REMOVAL. Customer and supplier masters
   stay on the finance side (supplier master is `payables`; the customer
   master belongs to `sales` as built by Finance A, with receivables).
   CRM adds leads, contacts and opportunities that carry a `customerId`
   only after conversion; removing CRM leaves every invoice and receipt.
3. PORTS WITH A FALLBACK. A module reaches another only through a small
   typed port declared in its own `ports.ts`, with a default that works
   when the other module is off:
   - quote line stock check: no `stock` => no check, no reservation;
   - purchase receipt to stock: no `stock` => receipt only, no movement;
   - purchase bill handoff: no `payables` => the order closes at receipt;
   - sale or purchase posting: no ledger => not applicable (ledger is core).
   Every port has a test for "other module on" and "other module off".
4. POSTINGS ONLY THROUGH THE POSTING HOOK. A module states what happened as
   plain data (`OtherPosting` shape: id, date, by, detail, balanced lines,
   plus `ruleId`), derived from its own state, one journal per event with a
   stable id, so a step taken back removes its journal and a rebuild never
   doubles it. Do NOT edit `ledger/books.ts` or `ledger/derive.ts` (Finance
   A owns them until it merges): put `<module>/postings.ts` exporting
   `<module>Postings(state, mode): OtherPosting[]`; the controller adds it
   to the hook at merge. Trial balance must balance and period locks apply.
5. INDUSTRY IS DATA, NOT CODE. A TEMPLATE (a JSON-shaped constant validated
   by a schema in `packages/contract`) holds: pipeline stages with
   probabilities, custom fields (key, label en/ar, type, required), the
   offer types (what is being sold: product, account, card, policy,
   construction package ...), required attachments per stage, the renewal
   rule (term in months, remind N days before, owner role) and the activity
   types. Ship four templates: `generic`, `trading` (goods and construction
   materials), `bank-products` (accounts, cards, loans, with required
   documents named only as the client's own checklist), `insurance-renewal`
   (quote, bind, renewal reminder). A test creates a fifth template as pure
   data and runs a lead through it: that is the proof that adding a client
   type needs no code change.
6. REUSE, DO NOT REBUILD. Renewal reminders and nudges use the existing
   expiry and reminder machinery and Tasks; contact attempts use the
   messaging-channel interface with its labelled "Demo channel" (no real
   dialling, e-mail or WhatsApp claim); documents use the existing
   attachment and evidence-room patterns; approvals use the request and
   sign-off engine (wording: sign off / book / decline, never "approved").
7. BACKEND COUNTS. Each module has its schemas in `packages/contract`, its
   rules and posting maths in `packages/engine` where it is arithmetic, its
   endpoints in `packages/api`, and unit tests for each. The browser demo
   store sits on top of the same rules; it is not the only implementation.
8. DEFAULT OFF FOR THE SAMPLE COMPANY. A Setup "Modules" page (task 18) holds
   one switch per optional module; they are OFF for the default Zarqan Demo
   Bank story, so goldens, leak-route lists and headline numbers do not move.
   Pages of a switched-off module are not in the nav, palette or search and
   their routes show the standard wall with a heading.
9. KERNEL USAGE. Each is a folder with `module.ts` (`defineModule`, with
   `requires` only for HARD needs: crm requires nothing; sales requires
   `ledger`; purchase requires `payables`; stock requires `ledger`), a
   `module.ui.tsx`, state slice, areas, audit lines, notes and tasks. New
   state is registered in tests/unit/module-state.test.ts REVIEWED and the
   kernel-registry ADDED lists.
10. LANGUAGE AND CLAIMS. UAE only; British spelling; Arabic parity for every
   string; no compliance, certification, KYC or insurance-regulation claim;
   no prices; fictional data only; no real integrations claimed.

## 2. Module map and who owns what
| Module | Id | Owner task | Needs (hard) | Optional ports |
|---|---|---|---|---|
| Sales invoicing, customers | `sales` | build-finance-a | ledger | stock, crm |
| Stock (items, movements) | `stock` | build-finance-a | ledger | purchase |
| CRM and sales pipeline | `crm` | task 16 | none | sales (convert, quote), tasks |
| Purchase | `purchase` | task 17 | payables | stock |
| Module switches, boundary tests | `modules` | task 18 | none | all |
Inventory depth (locations, reorder, reservations, receipts from purchase
orders) is a later task after build-finance-a is merged: do not start a
second inventory build.

## 3. The module-off matrix (task 18 owns the test)
For every subset in {each module off alone, all optional off, all on}:
the registry builds with no clash; no nav entry, command, link or tile
points at a disabled module; finance (ledger, payables, reports) loads;
the trial balance balances; period locks hold; the headline numbers are
unchanged; the leak and blank walks need no entry for a disabled module.

## 4. Per-client delivery (owner plan, with one recommendation)
Owner plans to copy the repository per client and customise. Recommendation
recorded in LEDGER 24dk: keep ONE codebase and give each client a PACK
(packages/tenant: modules on or off, settings, sector, templates, wording,
letterhead). Copy the repository only for code that is truly bespoke to one
client; otherwise every fix must be ported N times. The pack mechanism
already exists (najma, mirsal, elnilein); this contract extends it with
commercial templates and module switches.

## 5. Editions (owner direction, 30 Nov 2026): how the product is rented
The product is sold as editions, like Zoho and Odoo. An EDITION is data:
a name, a list of PRODUCT GROUPS and the base platform every edition gets
(sign-in, security, audit, messages and tasks, Setup, Home). A PRODUCT
GROUP is a set of modules that are sold and switched together because one
does not work without the other:
| Group (working name) | Modules | Notes |
|---|---|---|
| HR | people, organisation, documents, joining and leaving, leave, time and shifts, performance, learning and engagement, hiring, assets and IT, PRO | and payroll below |
| Payroll | pay run, payslips, WPS, gratuity, loans, settlements | requires HR (people records); posts to Finance when Finance is present |
| Finance | ledger, payables, bank reconciliation, tax preparation, budgets, fixed assets | core of the books; no other group imports it back |
| Sales | CRM and sales pipeline together with sales invoicing and receivables | CRM does not run without sales: ONE group, rented as one |
| Inventory | stock | works alone for counts; valuation and journals when Finance is present |
| Procurement | purchase, with supplier payables handoff | requires Finance's payables; receives into Inventory when present |
Editions: ONE (every group), and one edition per group, plus any pack the
owner defines by listing groups. The working names are MubinFlow One,
MubinFlow HR, MubinFlow Finance, MubinFlow Sales, MubinFlow Inventory,
MubinFlow Procurement: held as data (edition id and display suffix); the
product name itself only through src/brand.ts. No prices anywhere in the
product. An edition is applied by the client's pack
(packages/tenant): the pack lists the groups; the registry turns the
group list into module switches; `requires` and ports guarantee that what
remains works. A group whose hard needs are missing is refused with a
plain message when a pack is validated ('Sales needs Finance').
Rules: (a) the Modules page of task 18 shows editions and groups, not only
single modules, with the consequence line; (b) one test per edition runs
the module-off matrix for exactly that edition; (c) data written by a group
that is later removed stays in the store and is not shown, never deleted;
(d) the sample company runs edition ONE with the new commercial groups
switched off by default (so goldens do not move); the sales demo can switch
them on.

## 6. The master and the client copy (replaces rule 8 and sections 3 to 5)
- The master has everything built and visible, demonstrated on the Zarqan
  Demo Bank sample data. New modules are simply ON. To keep the headline
  figures and goldens still, new modules use their own pages and nav area,
  and their seeds post nothing to the default story's ledger or pay run
  (wording-only golden changes, regenerated with figure proof).
- Per client: duplicate the master, then delete the groups not bought, with
  the removal kit (scripts/remove-module.mjs, docs/ops/new-client-fork.md),
  then adjust, brand and customise. No packs, editions or switches in the
  master. The existing packages/tenant stays as it is (the kernel and the
  gate walks use it); stripping it is a separate later job.
- Company POLICY settings from earlier rulings (Compute pension, DIFC
  employer, Group view, early-leaving penalty ...) are not packaging and
  stay.
- What is deleted together (documentation, not code): HR; Payroll (needs
  HR); Finance (the core; nothing imports it back); Sales = CRM and sales
  invoicing as ONE group; Inventory; Procurement (needs Finance payables).
- The removal proof: a test runs the removal kit on a temporary copy for
  each group and for all optional groups removed; the copy must typecheck,
  pass the unit tests and its trial balance must balance. Rules 1 to 4
  (one-way dependency, masters on the finance side, ports with a fallback,
  postings through the hook) are the reason that works.
