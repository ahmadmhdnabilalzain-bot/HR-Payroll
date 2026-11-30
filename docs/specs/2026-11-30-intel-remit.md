# Remittance split (desk idea `desk-remit`, 30 Nov 2026)

Status: built in the demo. Route `#/desk/remit`, module id `desk-remit`,
nav area `desk.remit` (Me). LEDGER 24h; 24q: another party's licensed
activity is done only through a licensed partner connector.

## Purpose

Let a person record, for themselves, how they would split money AFTER
their salary has been paid in full to their own account by the normal
payroll file: a percentage of net pay or a fixed amount, to a beneficiary
label and a currency, with the demo partner's sample rate and fee shown
as a sample. The instruction is the person's own to give to their own
partner. Nothing here changes how salary is paid or the WPS file, and
nothing moves money.

## Data read

- The person's own payslip net pay (only for a percentage); nothing from
  anyone else's payslip.
- A `RemittancePartnerPort` (currencies, quote, instruction). The demo
  adapter is labelled "Demo adapter" on screen in English and Arabic. Its
  rates and fee are made up for the demo: not market data, not a quote.
- The person's own instructions, kept as append-only desk steps with
  undo. The beneficiary label is the only free text, up to 40
  characters; no account number, IBAN or document is asked for.

## The rule

Amount to split = fixed amount, or net pay x percentage, rounded down to
the fil. Converted = (amount - fee) x rate, rounded down to the smallest
unit. Instructions together cannot pass 100% of net pay, nor net pay,
and a person may keep up to five. The "Why this figure" drawer lists the
inputs and the arithmetic line by line, with the fee line from the
sample quote.

## What it does not do

It does not pay, exchange, hold or transfer money, does not alter the
salary file, does not pick or recommend a partner and does not compare
rates. Counsel must check the labour-law and WPS position before any
live partner is connected; the screen says so in words. No claim is made
that the feature is permitted, compliant or accepted by any authority.

## Legal position

Money services are another party's licensed activity (24q). This product
only records the person's instruction and would hand it to a licensed
partner connector. Whether wages may be split, and how that interacts
with labour-law and WPS payment rules, is for counsel to confirm for the
client before any live partner is connected. No rule is read or applied
here and none is claimed.

## Data-protection note

Instructions are private to the person who gives them. HR and the General
manager see only two counts (people using it, instructions kept): no
names, no amounts, no labels. The IT seat and read-only seats open
nothing. Hide amounts masks every amount, including the converted one. The
port contract carries a currency code, an amount and a label; never an
account number, a message or a location. The audit line carries the
action only, never a name, label or amount. There is no item page and no
file, so nothing reaches another seat's history.

## What a real connector needs

- A named licensed exchange or bank partner, and the client's own
  commercial account with that partner.
- Counsel's written view on the labour-law and WPS position, and on any
  consent, wording and record-keeping the partner requires.
- A hand-off where the employee gives their account details to the
  partner directly (not to this product), with the partner's own
  customer checks.
- A data-protection review and agreement covering what the partner
  receives (currency, amount, label) and its retention.
