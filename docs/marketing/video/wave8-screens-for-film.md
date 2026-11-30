# What the films can show from the real product (integration branch, 30 Nov 2026)

I built `origin/claude/integration-wave8`, ran it and captured 62 screens as the General manager seat
(`media/launch-film-v3/kit/public/cap/w8-*.png`, not in git). A screen is usable in a film only if it exists
**and** has demo data to look at. The first audience is a bank's board and executives, so each line is marked
for that audience. Nothing here is a claim about law or any authority.

| Screen (route) | State in the demo | For a bank's board | Use |
|---|---|---|---|
| Home, pay figure and why this number | Full: 933,730.94; lower than September by 19,669.06 | Core | Main film beat 20; reel 1 |
| Pay run fix, sign-off, journal PR-0001 (938,680.94) | Full | Core: two-person control | Main film beats 17, 21, 28; reels 1 and 4 |
| Payroll checks (`#/intel/fraud`) | Full: "Two people are paid to one account", "A bank account changed shortly before pay day" | Very strong: control before money moves | v2 main film, reel 1 |
| Payroll cash-flow forecast (`#/desk/cashflow`) | Full: balance 4,750,000.00, "Cover looks sufficient" | Strong: CFO | v2 main film, reel 4 |
| Access review for leavers (`#/desk/access`) | Full: one leaver, seven systems still open | Very strong: data-leak safeguard | v2 main film, reel 6 |
| Policy against practice (`#/desk/policy-gap`) | Full: nine comparisons, one difference | Strong: governance | Reel 6 |
| Role review prompts (`#/intel/role-creep`) | Full | Useful: segregation of duties | Reel 5 or 6 |
| Governance overview (`#/intel`) | Full: six tools | Useful as one glance | Reel 6 |
| Assistant (`#/assist/`) | Full: "Answers come from documented rules, not from an outside service" | Strong, with its guardrail sentence visible | Reel 6 |
| Reports, payroll summary, headcount and turnover, report builder | Full | Core | Reel 6 |
| CRM overview, pipeline, quotations (`#/crm`) | Full: pipeline 579,000.00, forecast 380,550.00; the demo's template is named for bank products | Useful: corporate relationships | Reel 2 |
| Sales invoices, aged receivables, quotes (`#/sales`) | Full: owed by customers 32,375.00 | Useful | Reel 4 |
| VAT return workings, corporate tax workings (`#/taxreturns`) | Full; says nothing is sent to the authority | Useful: CFO | Reel 4 |
| Invoice checks (`#/einvoice/checks`) | Full; says nothing is sent to or accepted by any authority | Useful | Reel 4, optional |
| Supplier payables overview (`#/payables`) | Full: five suppliers, six bills | Core for reel 3 | Reel 3 |
| Recruiting overview, pipeline board, interview slots | Full | Core for reel 5 | Reel 5 |
| Objectives dashboard and tree (`#/okr`) | Full | Useful | Reel 5 |
| Learning overview and catalogue | Full (courses include anti-money-laundering refresher, sanctions screening) | Strong for a bank | Reel 5 |
| Leavers and labour-rule reminders (`#/labourrules`) | Full; each line says it is a reminder, not a filing | Useful | Optional |
| Emiratisation optimiser (`#/intel/emiratisation`) | Full, but the page text names a regulator's rule | Relevant, but **not shown**: the film names no regulator | Left out |
| Purchase: requisitions, quotes, orders, bills to match | **Empty** in the demo | Core for reel 3 | Waits for the purchase demo data |
| Stock: places, valuation, transfers, low stock | Places and a valuation; the rest empty | Not for a bank | Left out |
| Bank feed (`#/ledger/feed`) | "Not read yet" | Would be strong | Left out until it has data |
| Website and social insights | Not connected | Low | Left out |
| Entities (`#/entities`) | "Group view is off" in the demo | Strong for a group | Left out until it is switched on in the demo |
| Settlement document (`#/exitdoc`) | "No settlement document has been issued" | Relevant | Left out until one exists in the demo |
| Warnings | The route I tried shows no record | Relevant | To be found and re-checked |
| Days outside the UAE, outsourced vendors, duplicate work, courier, fuel, building | Full | Low for a board film | Left out |

Not on this branch and therefore not in any film: subscriptions, helpdesk, manufacturing, marketing, contracts,
point of sale.

## What this changes

- **Main film, revision 2** (after the first assembled cut is delivered): two proof moments are replaced by
  stronger, bank-relevant real screens: "payroll checks before money moves" in the payday section and "access
  closed when someone leaves" beside the audit trail. The film-only screens still in the cut (salary file sent,
  the PRO case, the gratuity working) stay only where the real product has no equivalent with data.
- **Reels** follow the plan in `reels-plan.md`, reframed for a bank: reel 2 as the corporate relationship
  pipeline; reel 3 as requisitions, sign-off chain, supplier bills and payables, with no warehouse scenes; reel 6
  gains the assistant with its guardrail sentence and the access review.
