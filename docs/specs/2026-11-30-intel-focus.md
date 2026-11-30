# Calendar focus and meeting cost (desk idea `desk-focus`, 30 Nov 2026)

Status: built in the demo. Route `#/desk/focus`, module id `desk-focus`,
nav area `desk.focus` (Time, Today). LEDGER 24i; 24q returned meeting
tools to the backlog, so this is a read-only check, not a meeting tool.

## Purpose

Show which meetings in the next fourteen days overlap time that people
have set aside for focus, and what meetings cost as an estimate. Each
overlap is a suggestion to the organiser to consider moving the
meeting, booked as a task by a person. Nothing is declined, moved or
sent automatically, and no person is ranked or scored.

## Data read

- A `CalendarPort`: for each occurrence, the day, start, end, the
  organiser and the attendee ids, and an opaque reference. The contract
  has no title, body, notes, location, call link, response text or
  transcript, and an adapter must not return them. The demo adapter
  reads the app's own Meetings feed and is labelled "Demo adapter" in
  English and Arabic.
- Focus blocks each person sets for themselves (weekday, from, to),
  kept as append-only desk steps with undo.
- A grade-band hourly rate table the company enters (sample values in
  the demo, replaceable on the page). It is a rate for a band of
  grades, never an individual's pay.
- The people list: department and grade, to attribute counts to a team
  and pick a rate.

## The rule

A meeting cuts focus time when it overlaps a block an attendee set for
that weekday; overlapping blocks of one person count once. Cost of a
meeting = minutes divided by 60, times the sum of its attendees'
grade-band hourly rates, rounded to the nearest fils; the total adds the
meetings. Attendees whose grade has no rate are left out and counted.
Every figure has a "Why this figure" drawer with the inputs, the rule,
the arithmetic line by line and the basis ("as we read it").

## Who sees what

Everyone except IT and read-only seats opens the page. An employee sees
only their own meetings and blocks. A manager sees counts by team for
their team, no cost. HR and the General manager see all teams and the
cost. Teams of fewer than three people are added together so no one can
be picked out; the team table is in name order, never ranked. Cost is
derived from pay bands, so the IT seat never opens the page. Amounts
follow Hide amounts.

## Legal position (no claims)

This note makes no legal claim. Whether a company may measure meeting
cost, and how it informs staff about calendar use, is for the company
and its advisers to decide. The page is built so that it needs nothing
beyond the company's own calendar and what people declare themselves.

## Data-protection note

The calendar port carries no content of any meeting. Focus blocks are
the person's own entry and are shown to others only as team counts. No
transcript, message, keystroke or location is read, and no score of a
person is made. Retention follows the desk log (append only, with
undo); the audit line names the action, never a person, a note or an
amount.

## What a real connector needs

A `CalendarPort` adapter for the company's calendar system with an
account the company owns and consents to; a mapping from calendar users
to staff ids; a scope limited to time, duration and attendee ids (no
titles or bodies); a decision on whether private entries show as busy
only; the company's own grade-band rate table and a review of who may
see cost; and a note to staff on what the page reads.
