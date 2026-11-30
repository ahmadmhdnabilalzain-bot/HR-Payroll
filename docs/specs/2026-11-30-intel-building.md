# Building systems and energy (a connector port)

Status: demo scene with a labelled demo adapter. Written 30 Nov 2026.
LEDGER 24k: design the port, build when accounts exist. Route
`#/desk/building`, module `desk-building`, nav area `desk.building`
(People, checks), code in `apps/web/src/desk/building/`.

## 1. Purpose

Show how much each zone of the building is used and what it costs in
energy, as plain counts and kWh, so a person can ask whether a quiet zone
needs to be open on its quiet weekdays. It proposes; it never closes a
zone and never looks at a person.

## 2. Data read

The port (`BuildingPort`, `port.ts`) returns, per zone and day,
AGGREGATE data only: an average and a peak occupancy COUNT (whole
numbers) and the energy used in whole kWh; and per zone its code, label
and seat count. NO field may identify a person: no identity, no badge or
door event of a person, no Wi-Fi, device or location trace, no name. The
interface comment states this, and a unit test pins the adapter's output
to exactly the allowed keys and checks every number is a whole,
non-negative count. Lone-worker and door-alert features are excluded
because they track individuals.

Demo adapter: FICTIONAL sample data (four zones, weekdays of the last
four weeks), labelled "Demo adapter" in English and Arabic.

## 3. Figures and arithmetic

Per zone over the last 28 days up to today:

- Average occupancy = sum of the daily averages / days read.
- Peak occupancy = the highest daily peak, with its day.
- Energy = sum of the daily kWh.
- kWh per occupant-day = energy / sum of the daily averages (not
  computed when nobody was counted).
- Weekday use = sum of that weekday's peaks x 100 / (seats x days),
  whole percent. A weekday is judged only with 2 or more days of data.

Each figure has a "Why this figure" drawer listing the inputs, the rule
(as we read it) and the arithmetic.

## 4. Proposals and the setting

A zone with a weekday under the company's level becomes a proposal:
"zone B3 is used under N% of its seats on these weekdays: consider
closing it that day." The level (percent of seats, 5 to 90) is a
COMPANY-ENTERED setting; 30 is only the starting value and is shown as
such. A person books a review as a task or leaves it as it is; both go
through the desk log (undo, audit line without any number or name).

## 5. Seats

HR and the General manager (not read-only, not IT).

## 6. Legal position (no claim)

This spec makes no legal claim and no compliance, certification or
acceptance claim. We read no legal source for it. Whether a company may
use its building data this way is for the company and its counsel.

## 7. Data-protection note

Occupancy is a count per zone. In a very small zone a count can come
close to identifying a person, so a real adapter should not return zones
below a company-chosen size, and the company should say so in its notice
to staff. Nothing here is per person, and the page never reads who was
where.

## 8. What a real connector needs

- The account: the company's building-management or sensor platform and
  its energy-meter service, with someone who can issue read access.
- The scopes: read of aggregated occupancy counts and meter readings per
  zone and day. No access-control, badge, door, Wi-Fi, camera or location
  scope; no write or control scope.
- Contract limits: reduce the source to the five day keys and three zone
  keys before returning; round counts to whole numbers; never return a
  zone or hour with a single person; no raw events; the adapter keeps no
  copy beyond the page's own read.
- A way to switch the module off (`modules["desk-building"].enabled`).
