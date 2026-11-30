# Reference digest: CRM and sales in an earlier ERP build

Purpose: a read-only study of the owner's earlier ERP (Next.js and Prisma, built for one client) for the builders of
MubinFlow's CRM and sales module (task 16 of docs/BUILD-BRIEFS.md). It describes domain structure only. No code is
copied, and no client, company, person, price or real data appears. Nothing in the old repository was changed.

How to read it: the old system is a very large, single-client ERP where everything posts imperatively. MubinFlow is a
module set under docs/specs/2026-11-30-commercial-modules-contract.md (section 6 supersedes rule 8 and sections 3 to
5: no packs, editions or module switches; the master has every module ON). Use this digest for field lists, rules and
traps, then fit them to the contract: templates as data, ports with a fallback, one-way dependency, postings as data.

## 1. Entities, key fields and relations

Conventions in the old model: every row carries a company id; a document has a per-company number, unique with the
company; amounts are fixed-point decimals; most cross-module links are plain id columns, not hard relations (so a
module can be removed); every write is audited with actor and time.

### 1.1 Parties
- Accounts: the customer is the account; there is no separate account entity. A lead holds only free-text company and
  contact names until conversion creates the customer.
- **Customer** (the master, owned by the sales and receivables side): code, name (plus a second-language name for
  printing), kind (contractor, trader and similar), tax registration number, email, phone, address, city, territory,
  credit limit (0 means "none set"), payment term days, salesperson, active flag, optional "branch of" parent for a
  shared credit group, a "credit review pending" flag for customers made on the fly (cash only until credit is
  approved), created-by. Children: sites, contacts, leads, activities, quotations, orders, invoices, receipts.
- **Customer site**: a delivery or project location of one customer; quotations, orders and invoices may name one.
- **Contact**: customer, name, title, email, phone, primary flag. **Contact profile** (one per contact): roles (who
  signs, who pays, site engineer), preferred channel, notes.
- **Customer profile** (one per customer, kept apart from the master): group, industry, region, size band, tier, lead
  source, campaign, preferred channel and language, do-not-contact flag, licence number and expiry, signatory name and
  identity expiry, credit hold flag with reason and time, next credit review date, "merged into" pointer.
- **Customer group**: name, description, active. Used for price lists and reporting.
- **Customer merge request**: source, target, reason, status (pending, approved, rejected), requester, decider, and a
  record of rows moved per table. The duplicate is kept, inactive and marked merged, never deleted.
- **Customer item code**: the customer's own code and description for one of our items (prints on their documents).
- **Territory**: hierarchy (parent, cycle refused), manager, regions covered; **territory rule** (priority, region,
  industry, customer kind, size band, minimum credit limit); **realignment run** and **assignment change history**.

### 1.2 Lead, opportunity, activity
- **Lead**: number, title, company name, contact name, email, phone, source (referral, website, walk-in, cold call,
  exhibition, tender, existing customer, other), stage (new, qualified, proposal, negotiation, won, lost), estimated
  value, probability (defaults by stage, owner may override), expected close, owner, customer id (set only on
  conversion), lost reason, closed-at, notes. **Lead campaign** links a lead to the campaign it came from (one each).
- **Opportunity** (separate from the lead): number, name, customer or a free prospect name, lead, contact, owner,
  territory, team, stage key, status (open, won, lost, abandoned), amount, probability (from stage, overridable),
  forecast category (pipeline, best case, commit, omitted), expected close, source, competitor, next step and date,
  lost reason, closed-at.
  - **Opportunity stage** (per company, data): key, name, probability, order, is-won, is-lost, active.
  - **Opportunity stage change**: from, to, amount and probability at the time, who, when (history for movement and
    forecast accuracy).
  - **Opportunity-quotation link**: many quotations per opportunity, one flagged primary; the primary sets the value.
  - **Opportunity line** (product lines before any quotation), **opportunity split** (user, kind, role, share percent;
    revenue shares add to 100), **opportunity-to-order link** (one per opportunity).
  - **Forecast submission**: per person and period: pipeline, best case, commit, weighted, forecast, note, status,
    and the manager's adjusted figure with note.
- **Activity**: kind (call, meeting, email, site visit, task, note), subject, notes, due-at, completed-at, owner,
  linked lead and/or customer. Quotation follow-ups also create an activity, so one to-do list holds everything.
- **Campaign**: name, channel, start, end, budget, notes; unique name. **Campaign mailing** and **recipient** rows keep
  the audience, who was queued or excluded and the reason. **Web lead form** and **submission**: a public form per
  company key that opens a lead with the consent text and an address hash as evidence. **Consent link**: hashed token,
  purposes, status, expiry (double opt-in). **Sales team** (leader, members) and **sales target** (period month or
  quarter, subject user or team, metric, amount).

### 1.3 Quotations
- **Quotation**: number, date, valid-until, customer, site, lead, salesperson, status, discount percent, subtotal,
  discount amount, VAT amount, total, terms, notes, created-by, party name and tax number as issued (frozen copy).
  - **Quotation line**: line no, item, description, quantity, unit price, amount, tax code, plus sector flags.
  - **Quotation revision** (version chain): this quotation, the previous one, the root, revision number, reason. Each
    version is its own quotation row with its own number; the root is its own chain head.
  - **Quotation follow-up**: due, method (call, email, messaging, meeting, site visit), owner, note, outcome (no
    answer, call back, still deciding, negotiating, revision requested, verbal yes, not interested), done-at, and the
    linked activity.
  - **Quotation outcome** (one per quotation): result (won, lost), reason (price, availability, delivery time,
    specification, relationship, credit terms, service, project cancelled, project delayed, no response, other),
    competitor, competitor price, note.
  - **Share link**: kind (quotation or statement), document id, hashed token (never the token), expiry, revoked,
    view count and view rows (time, address, agent), and the customer's acceptance (name, designation, address).
  - **Availability check**: the last stock check on a quotation, per line (available, after returns, transfer, short).
    Non-blocking: it never changes status or stock.
- **Customer letter of intent** and **customer purchase order** (trading flow, optional): the customer's own paper,
  matched line by line to the quotation. Differences are rows (item not quoted, item missing, quantity, rate, payment
  terms, VAT) each with a decision (pending, accepted with a reason, revision requested). An amended purchase order is
  a new row, same number, next revision. The customer's reference is normalised (case, spacing) for duplicate checks.

### 1.4 Orders and billing (finance side, shown for context)
- **Sales order**: number, date, customer, site, quotation (unique), customer PO reference and date, payment and
  delivery terms, salesperson, discount, totals, status (open, partially delivered, delivered, partially invoiced,
  invoiced, closed, cancelled). **Order line**: item, quantity, price, delivered quantity, invoiced quantity,
  short-closed quantity with reason.
- **Delivery** and lines (draft, loading, gate check, quality hold, dispatched, delivered, cancelled), **delivery
  proof** (receiver count, signature, photos) and **delivery dispute** (resolution: recount, deliver balance, credit,
  replace), **delivery reconciliation** (shortage or excess decision).
- **Invoice**: number, date, due date, customer, order, kind (sale, service), status (draft, posted, partially paid,
  paid, void), subtotal, discount, VAT, total, paid amount, journal id, e-invoice status. **Invoice line** keeps the
  list price and the discount applied, so a discount is auditable.
- **Receipt**: number, date, customer, amount, method (cash, cheque, post-dated cheque, transfer, card), status
  (posted, post-dated pending, bounced, void), cheque number, date and bank, bank account, journal ids.
  **Receipt allocation** (receipt, invoice, amount; foreign amounts where relevant).

### 1.5 Pricing and credit
- **Price list**: code, name, customer or customer group, status (draft, active, closed), valid from and to, currency,
  renewed-from pointer, created-by, last-edited-by and last-edited-at (for maker-checker). **Price list line**: item,
  minimum quantity (quantity break), sale price. One line per item and break.
- **Trade price rule**: item family (or all), minimum quantity, discount percent. **Trade price override**: a sale
  below trade price waits for a manager; covers only the exact document fingerprint; single use; 14-day expiry;
  optional quantity tolerance.
- **Payment terms master**: code, name, kind (days, advance, other), days, aliases (so wording from a customer's
  paper is matched).
- **Credit application**: customer, status (draft, submitted, approved, rejected, cancelled), requested limit and term
  days, approved limit and term days, licence and signatory details and expiry, bank reference, guarantor, security
  cheque, decision note and who.
- **Credit review**: customer, status (pending, applied, rejected, cancelled), previous and new limit and terms, a
  payment-behaviour snapshot (average days to pay, bounced cheques, overdue, highest balance), next review date.
- **Credit hold event**: hold or release, reason, who, when. The customer profile holds the current state.

### 1.6 Collections
- **Collection profile** per customer: collector, yearly interest rate, grace days, simple or compound, minimum fee,
  contract clause, dunning-excluded flag, last dunning level and time.
- **Collection contact**: customer, invoice, channel (call, email, visit, messaging, letter), outcome (promised, no
  commitment, no answer, dispute, paid claimed, call back, wrong contact), follow-up date, who.
- **Invoice dispute**: invoice, reason (price, quantity, quality, not delivered, documents, other), amount, open or
  resolved. An open dispute keeps the invoice out of dunning.
- **Dunning level**: level, name, days overdue, minimum amount, repeat-after days, subject and body in two languages
  with placeholders, stop-supply flag. **Dunning run** (draft, sent, cancelled) and **dunning letter** per customer
  (level, overdue, oldest days, invoice list snapshot, delivery by email or print, status, credit-hold-set).
- **Interest run** (draft, approved, cancelled) with **interest lines** (invoice, outstanding, from, to, days, rate,
  amount, included flag, debit note id).
- **Collection strategy** per customer segment: weights for ageing, history, disputes, promises, exposure, promise
  record and contact outcomes; thresholds for automatic actions (escalate, hold proposal, task); high-risk line;
  priority and blend weight. **Credit hold proposal** (score, reason, pending or decided) and **score action log**
  (so a daily run never repeats a task or proposal). **Collector target** (collector, month, target).
- **Sales nudge**: rule, audience, cause key, status (open, snoozed, done, resolved), owner, party name, reason, amount,
  documents, link, days, snoozed-until, closed reason. Unique per company, rule and cause key. **Nudge event**:
  append-only timeline (raised, email drafted, call logged, snoozed, done, resolved) with a one-time request key.
  **Nudge setting**: per rule on/off and day count.

### 1.7 Documents, attachments, custom fields, approvals
- **Attachment**: entity type, entity id, file name, content type, size, SHA-256, bytes, note, uploaded-by, soft
  delete (row kept, deleted-by and time). A registry lists every entity type that may carry files and the permission
  to read and to add; the upload path takes the permission from the registry, never from the browser. Some records
  inherit visibility from the owning customer's salesperson.
- **Outbound email attachment** (a server-made PDF sent with a queued email, removed once sent) and **PDF batch**
  (a list of printable pages, each stored on its record and optionally emailed; counts done and failed).
- **Custom field**: entity type, label, type (text, number, date, yes/no, choice), required, help text, order, active,
  choice list typed in or drawn from a **custom master** (an administrator's own lookup list with entries).
  **Custom field value**: field, entity, value stored as text in a canonical form (plain decimals, ISO dates,
  "true"/"false"); unique per field and record. **Field control**: a role may not see (hidden) or not change
  (read-only) a standard field on an entity; enforced on the server, restricted fields keep their stored value.
- **Approval rule**: document type, name, minimum amount, optional minimum discount percent, approver role, active,
  optional levels (multi-step chain), escalation hours and mode (remind or escalate), anti-splitting window and action,
  conditions (departments, branches, cost centres, item groups, customers and suppliers). **Approval request**:
  document type and id, number, title, amount, status, approver role, requester, preparer, decider, comment, rule,
  current level and level count, level start, overdue marker. A decision is bound to the document version: if the
  document changed after the approver opened it, the decision is refused.

## 2. Status flows and who may move them

| Record | Flow | Who moves it (generic roles) |
|---|---|---|
| Lead | new, qualified, proposal, negotiation, won or lost (lost needs a reason) | owner or sales; manager sees all |
| Lead to customer | one-time conversion creates a customer with credit 0 and no terms | sales; credit comes only from an approved credit request |
| Opportunity | stages from a company list; won and lost stay fixed; open, won, lost, abandoned | owner, team members; manager adjusts forecast |
| Quotation | draft, pending approval, approved, sent, accepted, rejected, expired; a rejected approval returns it to draft with the reason | sales prepares and finalises; sales manager decides when a rule applies; the submitter cannot decide their own (preparer gap: see section 6) |
| Quotation versions | revise from approved, sent, rejected or expired; standing predecessor is withdrawn as expired | sales |
| Order | open, partly delivered, delivered, partly invoiced, invoiced, closed, cancelled (status is derived from line quantities) | sales creates; finance invoices; yard delivers |
| Invoice | draft, posted, partly paid, paid, void | finance only (a separate invoice right; sales cannot post) |
| Receipt | posted, or post-dated pending then posted on clearing, or bounced or void | finance; a post-dated cheque cannot clear before its date |
| Price list | draft, active, closed; renewal makes a new draft | the person who created or last edited a draft cannot put it into force; a second reviewer must have seen the latest version |
| Credit application | draft, submitted, approved, rejected, cancelled | requester prepares; finance approves; a second approver (general manager) if above a ceiling or a steep multiple of the current limit |
| Credit hold | hold, release | finance alone, immediately; sales may only ask |
| Credit review | pending (if it raises limit or terms), applied, rejected, cancelled | finance; reductions apply at once, increases wait for approval |
| Customer merge | pending, approved, rejected, applied | a senior approver; rows are repointed, duplicate retired |
| Dunning run | draft, sent, cancelled | prepared by one person, sent after check |
| Interest run | draft, approved, cancelled; then debit notes | preparer cannot approve |
| Sales nudge | open, snoozed, done (with reason), resolved (by the daily job) | salesperson; the job closes stale causes |
| Share link | active, revoked, expired; customer acceptance is a request to convert, not an order | sales creates; the public side only views and accepts |

Direction of travel is one-way and explicit: each transition is a named function that checks the current status and
writes an audit row. Approval and document status are changed in the same transaction.

## 3. Business rules worth copying

**Credit control**
- Exposure = unpaid posted invoices plus the undelivered value of open orders (each order counted in proportion to
  what is still to deliver, with its own discount and VAT). Over the limit only when a limit is set and exposure
  exceeds it. A customer in a credit group is measured as the group: the head's limit against everything its members
  owe and have on order. Show the position on the quotation and order forms as you work.
- The limit is a visible warning, not a hard block. The hard stops are: credit hold (one hold stops the whole group),
  a legal stop, a closed customer file, and "cash only" for customers made on the fly until a credit limit is approved
  (their paid-on-account money must cover what they owe plus what is ordered and not invoiced; the check locks the
  customer row so two simultaneous documents cannot both pass).
- Any change that raises risk (higher limit or longer terms) needs a second person; anything that lowers risk may be
  applied at once by finance. A first limit from zero is judged by amount; later increases by amount and by multiple
  of the current limit, and either may need a second, senior signature.
- A new customer starts at limit 0; no form, import or API may set credit directly. Credit comes from an application
  with documents (licence, signatory, bank reference, optional security) and a periodic review that records payment
  behaviour over the last 12 months (a post-dated cheque counts as paid on its cheque date only once cleared).
- Hold and release are an audit trail of their own with reasons. A collection score can propose a hold, which finance
  decides; it never holds silently.

**Quotations**
- Validity is a date on the document; it cannot be before the quotation date. A daily job expires approved and sent
  quotations past their date, tells the salesperson and links to "re-quote". Re-quote or revise starts a new draft,
  same customer and lines, re-priced as of today, with the same validity length.
- Discount and value approval: a rule has a minimum amount and an optional minimum discount percent; a discount rule
  fires when the document's discount reaches the threshold whatever the amount. Without a matching rule the quotation
  is finalised at once. The sample rule was a 10 percent discount going to the sales manager.
- Closing the loop: a direct order may not dodge approval; if the same document as a quotation would have needed
  approval, the direct order is refused. A below-trade-price sale needs a single-use, 14-day manager override.
- A lost quotation must record the main reason and, unless the project itself stopped or slipped, the competitor.
  Won or lost feeds win/loss reports and closes open follow-ups automatically.
- Agreed prices: a line priced below the customer's agreed list on the document date produces a notice. Price resolution order: the
  customer's own active list, then the customer group's, then the item's standard price; within a level the latest
  start wins; the highest quantity break not above the quantity applies; unknown quantity takes the smallest break.
  Renewing a list creates a draft with every price moved by a percentage; when it goes live the old list ends the
  day before, so two agreements never overlap. A daily job closes lists past their end date, after sending the
  expiry alert, so a list is reported once before it closes.

**Renewals and repeat orders**
- The old system has no recurring-order feature; the nearest is a direct order, created without a quotation for customers who order repeatedly or walk in (it is still refused if a quotation would have needed approval). Also: price-list renewal (above), contract
  renewal alerts a set number of days before the end date, document-expiry alerts (licence, signatory identity,
  credit review), "re-quote" of an expired quotation, and the dormant-customer nudge (customer active in the last 24
  months with nothing for 90 days). MubinFlow's renewal rule (term, remind N days before, owner role) is new design:
  borrow the alert-before-end pattern and the one-alert-per-person-per-stage rule, not a recurring-order engine.

**Follow-up cadence**
- After a quotation goes out the default chase is a call after 2 days, a messaging reminder after 5, a visit after 10.
  An open quotation always has a next follow-up: if a person plans none, a call is planned 3 days after the last one.
  Recording an outcome ticks off the activity and plans the next. Only approved or sent quotations can be chased.
- "Gone quiet": nothing recorded for N days (default 7, from the last touch or the quotation date) and nothing
  planned for today or later. Flags the manager.
- Nudge rules (daily job, one row per company, rule and cause; a new cause raises a new nudge; a done nudge is never
  raised again for the same cause; a snoozed one returns by itself): quiet customer 90 days; quotation unanswered 7
  days; quotation expiring in 3 days; overdue invoices 7 days past due; promise to pay reached its date; supplier not
  replying 3 days. Each rule switchable with a bounded day range. Owner decision there: the system sends no sales
  email; it tells the person whom to follow up, and they act. That matches MubinFlow's labelled Demo channel.

**Numbering**
- Pattern: a short prefix per document type, then a two-digit year of the document date, then a five-digit running
  number, restarting each year, per company. Generated inside the posting transaction from one counter row per
  company, year and series. Customer-supplied references (their purchase order number) are normalised for duplicate
  checks and are a separate field, never our number.

**Other rules**
- Duplicate guard on customers: same tax number, similar name after stripping legal forms and punctuation, or same
  last nine phone digits. Duplicate receipts (same customer, amount, method, day, account) need a written reason and a
  second person; a repeated cheque number is always blocked.
- Record restriction: a person limited to own records sees leads they own and opportunities where they are on the
  sales team; attachments follow the owning customer's salesperson.
- Consent: marketing needs a recorded yes; double opt-in from the customer; withdrawal applies at once and cancels
  queued mail; staff cannot type a "confirmed" source themselves.
- Dunning default ladder: friendly reminder at 7 days overdue, second at 21, final notice at 45, stop supply at 60;
  minimum amount, repeat interval (14 days), disputed invoices excluded, customers flagged "never dun" excluded.
- Interest on late payment: simple (or compound) on each day's open balance from due date plus grace, cut at every
  settlement or reversal, each day charged once, minimum fee, approved by a second person, then one debit note per
  invoice line outside the scope of VAT.

## 4. How sales posts to finance

Quotations, opportunities, leads, follow-ups and sales orders post nothing. Revenue and receivables are created only
at these events, through one posting function that refuses unbalanced entries, closed periods and inactive accounts:

| Event | Debit | Credit |
|---|---|---|
| Delivery dispatched (goods sales) | Cost of goods sold, at stock value | Inventory |
| Invoice posted | Trade receivables (total, tagged to the customer) | Revenue by invoice kind or line key, net of discount; output VAT. Service lines carry no cost of sales |
| Receipt by cash, cheque, transfer, card | Bank | Trade receivables |
| Receipt by post-dated cheque | Post-dated cheques receivable | Trade receivables |
| Post-dated cheque cleared | Bank | Post-dated cheques receivable |
| Receipt reversed (bounced or in error) | Mirror of the clearing and receipt entries | invoices reopen |
| Invoice voided (posted, unpaid) | Mirror of the invoice entry | |
| Credit note to customer | Revenue, output VAT (stock back at cost where goods return) | Trade receivables (and cost of sales for goods back) |
| Credit note refunded | Trade receivables | Bank (needs a second person) |
| Customer advance | Bank | Customer advances (or receivables); output VAT held on advances |
| Delivery not yet invoiced at period end (optional) | Unbilled receivables | Revenue and VAT; released when invoiced |
| Late-payment interest | Trade receivables | Interest income |
| Expected credit loss run at month end | Doubtful-debt expense | Allowance (contra receivables) |
| Small balance written off | Write-off expense | Trade receivables |

Notes: allocation rows alone (receipt against invoice, on-account applied later) post nothing. The
journal is stamped with the document; an invoice may not be edited once posted, only voided or credited. The receipt
allocation locks every allocated invoice in a fixed order before reading what is outstanding, so two receipts cannot
settle the same balance.

## 5. Reports and dashboards
- Sales dashboard tiles: invoiced this period (against last month and last year), order book, quotation conversion,
  quotations open, average discount, customers over credit limit, follow-ups overdue; charts: invoiced by month, open
  quotations by stage and age, top customers, top items, sales by salesperson. Period picker: this month, last month,
  this quarter, year to date.
- CRM: pipeline board (open value, weighted forecast = value times probability, win rate, won this year, leads by
  stage with move buttons); follow-ups list (due and overdue first, everyone or mine); quotation follow-through and
  quiet-quotation control; win/loss analysis (win rate by number and value, lost value by reason, by salesperson, by
  product family, by value band); campaign source and revenue; territory and team forecasts by close month, owner,
  territory or stage; forecast submissions with a manager adjustment and reason; sales targets (invoiced, collected,
  new customers, quotes sent, orders won) per person or team and period, with weighted pipeline coverage.
- Enquiry-to-cash pipeline: per salesperson and month, value at each stage reached and the conversion between
  consecutive stages; optional documents (letter of intent, purchase order) are not counted as steps.
- Customer 360: outstanding and overdue, credit available, cheques waiting, open quotations and orders, invoices with
  ageing buckets, contracts, contacts with one-click actions, and the follow-up timeline.
- Receivables: ageing at any date reconciled to the control account, statements, collector work list (score,
  promise-to-pay status, last contact), collector targets and performance, dunning and interest runs, credit control
  list (over limit, overdue, on hold, due for review). One definition of "over the limit" is used on every screen.
- Credit alerts at stages ahead of expiry (price lists, licences, signatory identity, credit reviews).

## 6. Hard-won lessons recorded in the old repository's own documents

- One definition, everywhere (finding F15): the sales dashboard counted only unpaid invoices against the limit while
  the credit control screen also counted open orders, so the two disagreed. Fixed by a single shared function.
- Rounding (F16): an area-priced quotation total was two minor currency units below the figure printed in its own terms. Pin the
  rounding rule for document totals and test the printed text against the stored total.
- Wording must match behaviour (F6, F12): a screen that said "approved automatically" when documents actually went to
  a manager, and an e-invoice panel that implied delivery to a provider while a sandbox was in use. Do not overstate.
- Two quotation and order pages failed to load and a service invoice failed to save until a restart (F1, F2): keep a
  smoke walk of the main create and open paths.
- Approval trap (permission review): a quotation approval request was raised without the preparer's id, so the
  "preparer may not approve" rule could not fire. Always pass preparer and submitter. Also: without a configured
  discount rule the standard setup had no discount approval at all; ship the rule as data, not as a seed-only extra.
- Direct orders must not bypass quotation approval; the permission matrix records that such an order is refused and
  verified.
- Credit cannot be set by the API or a new-customer form (forced to 0); opening credit loads once through a guarded
  import path that refuses a customer that already has terms. Open risk recorded there: an import could still load
  credit after go-live without approval; proposed fix is a go-live flag or a second-person commit.
- Concurrency (two independent audits): deadlocks came from taking the number counter and the order in opposite
  orders. Fix: one lock order everywhere (order, delivery, stock, counter, invoices); lock the customer row for the
  cash-only cover check; lock allocated invoices in id order before reading outstanding; derive order status from
  line counts in one statement; submit keys so a double click returns the first document instead of a second.
  A retried transaction must write nothing outside its transaction.
- Month close raced with postings (a voucher could land in a month being closed); fixed by share-lock on read and
  exclusive lock on close. In MubinFlow, period locks apply (contract rule 4).
- Refund and contra without a second person was a blocker in a finance review; so was zero-rated treatment of
  interest notes (they are outside the scope of VAT, not zero-rated). Every action that extinguishes a receivable needs
  a second person, and reversal of such an action also needs one.
- Approval decisions are bound to the document version; an edit after opening makes the decision stale.
- Price list maker-checker: whoever edits a draft becomes the person who may not put it into force; a reviewer who
  opened an older version must look again.
- Never trust ids from the browser: every query filters by company; a lead id stored on a quotation is only used
  with the company scope; tokens are random, only a hash is stored, malformed tokens are refused before any lookup,
  public routes are rate limited, expired or revoked or unknown links all look the same to a visitor.
- Shared link acceptance is only a request to convert; it creates no order.
- Observation from this study, not a recorded lesson: the old system has three overlapping pipelines (fixed lead
  stages, configurable opportunity stages, a quotation-based enquiry-to-cash view). MubinFlow should keep one
  template-driven pipeline and derive quotation status views from it.
- Many CRM extras were built behind per-company switches whose defaults keep the old behaviour; loosening a control
  went through a second-person confirmation. Reasonable pattern for policy settings.

## 7. Specific to the client's business: do NOT copy

- Scaffolding and formwork vocabulary and flows: enquiry allocation, design desk and design status, site survey stage,
  quantity take-off and bill of materials, area pricing by height band, truck trips and weight, hire, minimum hire
  periods and rental rates (all removed later by the client), on-hire and returns registers, security deposits, item
  condition (new, used, refurbished) carried through every document, third-party material flag on lines.
- Yard, loading, gate check, quality hold, transport request and delivery proof with receiver counts and disputes.
- Group of companies with intercompany sale mirroring, group consolidation, one tax group and group-view reports.
- Letters of intent and customer purchase order matching, trade price rules for trade customers, customer item codes
  and payment-terms wording match: a trading-template idea at most, not core.
- Tax-specific treatment: invoice tax points, e-invoicing document types, bad-debt relief, expected credit loss
  provisioning, interest notes: statutory and client-specific; MubinFlow makes no compliance claim.
- Project and contract management (retention, variations, securities), metal price feeds, legal-case transfer of
  receivables, bill and cheque discounting with banks, advances accounts, delivered-not-invoiced accrual.
- Heavy approval engine features (multi-level chains, delegations, anti-splitting, escalation): use MubinFlow's
  existing request and sign-off engine instead.
- Client-specific roles, personas, demo data, the assistant and e-signature tooling.

## 8. Mapping: old concept to suggested MubinFlow concept

| Old concept | Suggested MubinFlow concept | Where the contract differs |
|---|---|---|
| Lead (fixed stages) | CRM lead; stage comes from the active template | Stages, probabilities and activity types are template data (rule 5), not an enum |
| Opportunity and stage list | Opportunity in a template pipeline (board and list) | One pipeline only; renewal stage comes from the renewal template, not a second pipeline |
| Opportunity won with a term | Renewal record with date and reminder task N days before (default 30) | New design; template carries term and owner role; reuse existing reminder and Tasks machinery (rule 6) |
| Activity (call, meeting, task, note) | CRM activity with due date and owner, on the record timeline | Types are template data; contact attempts only over the labelled Demo channel |
| Quotation follow-up cadence | Follow-up nudge rules with visible rules and tasks | No real sending; tasks and notifications only |
| Customer (master with credit limit) | `customerId` only after conversion; master stays on the finance side | Rule 2: customer master belongs to sales as built by Finance A; CRM never owns it |
| Contact, contact profile | CRM contact with roles | Contacts live in CRM; customer link is set on conversion |
| Territory, rule, realignment | Optional owner or region assignment rule | Likely out of scope for task 16; only add if a template needs it |
| Customer profile and group | Template custom fields plus a segment tag | Custom fields are template data, validated by a schema in packages/contract |
| Quotation, lines, validity | Quotation with lines, validity date and versions | One-click conversion to customer and sales invoice draft goes through the sales port, with an in-module fallback; test both |
| Quotation revision chain | Quotation versions (each a snapshot, root pointer) | Same idea; version is a field on one quotation, not separate numbers, unless sign-off needs it |
| Approval rule (amount or discount) | Sign-off route by amount | Use the existing request and sign-off engine; wording is sign off, book, decline, never "approved" |
| Quotation outcome and lost reasons | Lost reason and competitor, win/loss report | Lost reasons are a template list |
| Share link with acceptance | Optional customer link (view, accept as request) | Defer; no real customer-facing delivery is claimed |
| Price list, quantity breaks, trade rules | Optional price list in the sales module | Belongs to sales, not CRM; resolution order and maker-checker are worth copying |
| Credit application, review, hold | Credit limit and hold on the customer (sales side) | Finance side; warning on the quote form, hard stop only for hold; no CRM-owned credit |
| Collections (dunning, interest, scoring) | Defer; a plain overdue list and follow-up nudges first | Receivables are the finance side; no dunning engine in task 16 |
| Sales order, delivery | Out of task 16 unless the sales module provides them | Stock check on quote lines goes through a stock port; no stock means no check and no reservation |
| Invoice, receipt, allocation | Existing sales and receivables flow | Postings only as data through `<module>/postings.ts`: one journal per event, stable id, derived from state, so stepping back removes it. The old imperative post and mirror-reverse model does not apply |
| Posting function (balanced, period open) | Posting hook (`OtherPosting`) | Do not edit ledger books or derive; period locks and trial balance still apply |
| Attachment (entity type, hash, soft delete) | Existing attachment and evidence-room pattern | Reuse, do not rebuild; required attachments per stage come from the template |
| Custom field and custom master | Template custom fields (key, label in English and Arabic, type, required) | Data in a template validated by schema; Arabic parity for every string |
| Field control (hidden, read-only) | Seat permissions (sales manager, rep, finance read-only, none) | Use the existing permission model |
| Audit row on every write | Audit trail for every action | Same, as the contract requires |
| Sales nudge job and timeline | Follow-up nudges and the record timeline | Same shape; tasks plus notifications, Demo channel only |
| Dashboards and reports | Pipeline, win rate, activity and renewals-due reports, with PDFs | Arithmetic in packages/engine with unit tests; explain drawers on forecast |
| Per-company switches for controls | Policy settings only | No packs, editions or module switches in the master (section 6) |
| Document numbering | MubinFlow's own numbering convention | Prefix, year, running number is the old pattern; follow MubinFlow's convention; one-way dependency still applies |
Contract checks to carry into task 16: the import boundary test (finance and core never import crm); a port test for
"other module on" and "other module off"; a fifth template added as pure data that runs a lead end to end; module
state registered in tests/unit/module-state.test.ts; British spelling, Arabic parity, no prices, fictional data, no
compliance or insurance-regulation claim.
