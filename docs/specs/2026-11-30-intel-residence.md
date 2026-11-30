# Declared-travel residence tracker (desk/residence, LEDGER 24g item 5)

Status: built as a demo module (30 Nov 2026). Route `#/desk/residence`,
module `desk-residence`, nav areas `desk.residence` (HR and the General
manager) and `desk.my-residence` (manager and employee).

## Purpose
Show, from trips people DECLARE THEMSELVES, the days each person has
spent outside the UAE, and raise a prompt when a person nears the
company's own limit. As ruled in 24g item 5: no tracking of where anyone
logs in from, no location, no permanent-establishment tax view. Nothing
is filed.

## Data read
- Trips a person declares on their own seat: leaving date and a return
  date, or "still away" (the return is recorded later by the person).
- The company's own settings, kept as desk-log entries: the limit in
  days, the alert steps (for example 90, 60 and 30 days left), the
  look-back in days, and whether the leaving and return days both count.
  Until set, a labelled "demo setting" shows.
- Days away are summed inside the look-back ending today; days left are
  the limit less days away. Both have an explain drawer.
- The demo carries a few fictional sample trips, labelled as such.

## Legal position, without claims
No legal limit is stated. The page says the limit is "set by your
company; your PRO confirms the rule". No primary text was read for this
page, so no legal number appears. A line to look at is a prompt for a
conversation, never a finding about a person, and no authority is said
to accept anything.

## Data-protection note
The page holds only what people declare. It reads no login place, no IP,
no device and no location. Employees and line managers see only their
own trips; HR and the General manager see everyone's. IT and read-only
seats see nothing, because the page names people and their time away.

## What a real connector needs
None is needed for the declared trips. If the client wants a check
against another record (for example leave taken), that is a separate
decision for the client and the data-protection owner, with consent;
this module does not read travel, immigration or location data.
