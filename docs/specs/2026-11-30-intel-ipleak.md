# Leaver checklist for company information (desk/ipleak, LEDGER 24h)

Status: built as a demo module (30 Nov 2026). Route `#/desk/ip-leak`,
module `desk-ipleak`, nav area `desk.ip-leak` (HR, General manager and
the IT manager). Item pages `#/item/desk/ip-leak.<person>` (HR and the
General manager).

## Purpose
A checklist and an access review of company systems the company owns,
for each person who is leaving or has left in the last 90 days. As ruled
in 24h: no personal-account monitoring. NOTHING reads a personal
account, personal email, messages, files or browsing, and the product
reads no logs. The page says so on the screen.

## Steps per leaver (each marked by a person)
Each step is a desk step: logged with the date, written to the audit
trail, with an undo. Due dates are the last working day plus days set in
`ipleak/seed.ts` (company entry, fictional sample values):
- Remind the leaver of the confidentiality terms in the contract: last
  day minus 7. Links to the resignation record (the letter) if one
  exists, else to the employee file. HR only.
- Hand over files to a named owner: last day minus 7. "Book the handover
  task" books a task for the leaver's line manager. HR only.
- Close access to each company system the person held (the access
  systems list the access review also reads, seven systems): last day.
  A system already marked closed in the access review counts as closed
  here ("Closed in the access review").
- Return company devices and documents: last day; shows the equipment
  IT's own record still shows as held.
- Rotate the shared credentials the person knew (IT): last day plus 1.
- Review the access log of each of five company systems for the last 30
  days: last day plus 3. The product reads no log: the list names the
  company systems to check and the step is a manual "checked" mark by IT
  or HR with a date.

## Seat rule (decided)
HR and the General manager see and mark every step. The IT manager sees
the leaver's name, role and last day and the system steps only (access,
devices, credential rotation, log checks) and may mark those; the
contract and handover steps, the resignation or employee-file link and
the handover task are not shown to IT. No pay is read or shown to anyone
on this page. Read-only seats, managers and employees are told "Not
available". The item page is HR and the General manager only.

## Data read
The leaving list, the staff file (left in the last 90 days),
resignation records that are not withdrawn or declined, IT's equipment
record (while the IT module is on), the access review's closed marks and
the desk log. Written only to the desk log and, for the handover, a task.

## Legal position, without claims
No law or rate is stated. The confidentiality reminder points at the
contract the company holds; the page says nothing about what the
contract or the law requires, claims no compliance, and no authority is
said to accept anything. A checklist is a list of steps a person marks,
not a finding about the leaver.

## Data-protection note (PDPL check)
The data kept is the leaver's name, role and last working day, and which
person marked which step on which day (desk log). No personal account,
no private message, no file content, no browsing, no location and no
login place is read or stored; the log-check step stores only that a
person checked and when. Purpose: protecting the company's own
information on company systems. The company should confirm its lawful
basis and notice to staff for access reviews of its own systems with its
adviser; the page makes no claim on that.

## Explain drawers
"Why these figures" (who is listed, each leaver's done/open/past-due
count, the sums) and "Why these dates for <name>" (last working day plus
each step's days, line by line).

## What a real connector needs
None for the checklist. A real company might connect an identity
provider to read which accounts exist; that would be a separate port
with its own data-protection review and is not built.
