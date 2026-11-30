# Hiring return and revenue per head (desk idea `desk-hiroi`, 30 Nov 2026)

Status: built in the demo. Route `#/desk/hiroi`, module id `desk-hiroi`,
nav area `desk.hiroi`. LEDGER 24h.

## Purpose

For each department: heads, payroll cost per head, and, only where the
company gives a revenue figure, revenue per head. For each open
requisition, a simple labelled ESTIMATE of payback in months, so a
hiring conversation has a number to start from. It is a prompt, not a
forecast.

## Data read

- Cost by department: the payroll's own figure (the latest month's
  gross pay per department, the same one Home shows), read only. Cost
  per head is that figure times twelve over the department's heads,
  rounded to the fil.
- Open requisitions and the first-year cost of a hire at the foot of
  its grade, from the hiring module, read only.
- Revenue: never assumed. It is a company-entered figure per department
  over the last twelve months (logged with date and person, with undo) or
  it comes through the `RevenuePort`. A typed figure wins over the port's
  for the same department.
- The demo adapter reads the app's own issued sales invoices (net of
  VAT, last twelve months) and returns one company row; it has no
  department split. The screen labels it "Demo adapter".

## The estimate

Payback (months) = annual cost of the hire / (the department's revenue
per head / 12), to one decimal, with every input and each line of the
arithmetic in the drawer. It has no ramp-up time, no other cost, no
margin and no growth. Where revenue is not given, the page says "Not
computed" and why.

## What it does not do

Revenue is a department figure; it is never attributed to a person and
there is no field or column for one. No ranking, no score, no
productivity judgement of anyone. It changes no budget, request,
requisition or pay.

## Legal position

No legal rule is applied and none is claimed. The estimate is arithmetic
on the company's own figures. The product states no compliance,
certification or authority-acceptance position for this screen.

## Data-protection note

The page shows department cost and the cost of a hire, so it is closed
to the IT seat, read-only seats and managers; HR and the General manager
open it. Hide amounts masks every amount, in the page and in the file.
Audit lines carry the action only. The port contract allows company and
department revenue as whole fils; it does not allow revenue, deals,
contacts or notes attributed to a person, customer content, messages or
location (see `port.ts`).

## What a real connector needs

An accounting or CRM adapter implementing `RevenuePort`: the client's own
account and consent; revenue by department (a mapping from the system's
cost centres or dimensions to the product's departments, owned by the
company); a stated period and basis (net or gross of VAT, issued or
paid); and a data-protection review confirming that only aggregate
department figures cross the seam. A connector that can give only a
company total returns the company row and the company types the rest.
