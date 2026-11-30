# Office-space optimiser (desk idea `desk-space`, 30 Nov 2026)

Status: built in the demo. Route `#/desk/space`, module id `desk-space`,
nav area `desk.space` (People, Insight). LEDGER 24h: declared
attendance only.

## Purpose

Show how many desks the office days people declare actually need, how
many desks sit idle, and a proposal for sharing desks. The proposal is
booked as a task for HR or the General manager; nothing is applied.

## Data read

- Desks per zone and site, entered by the company (sample values in the
  demo, replaceable on the page).
- Each team's declared office days: the app's own work-from-home rule
  (the days allowed in a month, read as a share of the Fridays); where
  no declaration covers a team, a pattern the company enters (per cent
  in the office, Monday to Friday); where there is neither, the team is
  read as in the office every day and the page says "assumed".
- Headcount from the people list, by site and team.
- An optional spare share (per cent) and an optional cost of one desk
  per month, both entered by the company.

Nothing is read from Wi-Fi, badges, doors, devices or location.

## The rule

People in the office on a weekday = sum over teams of their declared
or entered share. Desks needed at a site = that total rounded up to a
whole desk; the company's need is the sites added. Peak = the busiest
weekday; average = the five days added and divided by five; idle share
= desk-days not used over all desk-days. Desks kept = peak plus the
spare share, rounded up and never above the desks there are; desks freed
= desks now minus desks kept; people per desk = headcount over desks
kept. A saving in money = desks freed times the desk cost, shown only
when the company has entered a desk cost. Every figure has a "Why this
figure" drawer with the arithmetic line by line.

## Who sees what

HR and the General manager only, and not on a read-only seat. IT never
opens it, since a desk cost is a cost figure. Amounts follow Hide
amounts. Counts are by team; teams of fewer than three people are added
together, and no list of individuals by attendance habit exists.

## Legal position (no claims)

This note makes no legal claim. The page uses what people have declared
in the app and what the company enters; any use of attendance data in
the company is for the company and its advisers to assess.

## Data-protection note

No individual's attendance is shown, stored or inferred by this page:
it works from declared days and team counts. No location, network,
badge or door data is read. Entries are append-only desk steps with
undo; the audit line names the action only.

## What a real connector needs

None is required for the declared-days reading. If the company later
wants measured use, that is a different feature with its own review: it
would need the company's own building system, a decision on aggregation
(team level, no individual lines), and a notice to staff before any use.
