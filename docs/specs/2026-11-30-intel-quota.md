# Sales quota balancer (desk idea `desk-quota`, 30 Nov 2026)

Status: built in the demo. Route `#/desk/quota`, module id `desk-quota`,
nav area `desk.quota`. LEDGER 24j: a proposal for the sales head with
its basis shown, not automatic.

## Purpose

Share the company's sales target for a period across the sales team by
each person's capacity, and show the basis. It is a proposal: the sales
head reads it, then books a task or marks it reviewed. Nothing here
changes a target record, a commission or any pay.

## Data read

- The target for the period: typed by the company on the page, logged
  with the date and the person (an append-only desk step, with undo).
  Nothing is assumed; the sample figures are a button and are made up.
- The staff list: who is on the team (job titles that say
  relationship, sales or business development; the demo's reading of its
  roster), join and leave dates.
- Booked leave per person in the period (the app's own records).
- The app's own sales records (quotes won in the period, quotes sent and
  still open), shown as company totals for context. They are not used
  to weigh anyone.
- Optionally the present split per person, typed by the company, so the
  page can show the difference.

## The rule

Capacity = working days in the quarter that holds today (Monday to
Friday; public holidays are not taken off) from the day the person
joined to the day they leave, less booked leave. Share = target x
capacity / team capacity, in whole fils, rounded down; the fils left
over go one each to the largest remainders, ties to the lower staff
number. The shares add up to the target exactly, and the result does not
depend on the order of the list. The arithmetic of every figure is in the
"Why this figure" drawer.

## What it does not do

No ranking, scoring or judgement of any person; the weights are days
only. No result of any salesperson is weighed. The table shows
allocation numbers and their basis only. It does not write to
commissions, payroll or any target record.

## Legal position

No legal rule is applied and none is claimed. How a quota is set, and
how it relates to a contract, a commission plan or a pay change, is the
company's decision, with its own advice. The product states no
compliance, certification or authority-acceptance position for this
screen.

## Data-protection note

The page names staff and shows pay-related figures, so it is closed to
the IT seat, to read-only seats and to managers; HR and the General
manager open it. Hide amounts masks every amount, in the page and in the
file. The audit trail lines carry the action only, never a name, a
note or an amount. Capacity uses leave dates, not the kind or reason of
leave. The page reads no message, keystroke or location data.

## What a real connector needs

A real CRM or quota system would supply the team list, the period and
the present split, and the deals won and open by owner. Before it is
connected the company needs: its own account and consent to read; a
statement of which fields are read (no private notes or contact
content); a data-protection review of reading per-owner sales records;
and the company's own public-holiday calendar for capacity. The
proposal rule stays the same.
