# Midday-break evidence on hot days (desk/midday, LEDGER 24i)

Status: built as a demo module (30 Nov 2026). Route `#/desk/midday`,
module `desk-midday`, nav area `desk.midday` (HR and the General manager).

## Purpose
Keep EVIDENCE of what was scheduled for outdoor-role staff across the
company's own midday-break window on hot days, and of what HR did about
each day. The page makes no compliance claim and no claim that any
authority accepts anything.

## Data read
- The company's own setting (window dates, break hours, heat-index
  threshold, roles counted as outdoor work), kept as desk-log entries so
  it undoes and is in the audit trail. Until the company enters one, the
  page shows a labelled "demo setting".
- Heat readings through the WEATHER PORT (`port.ts`): a day and a heat
  index, nothing else. The only adapter here is the labelled demo one.
- The app's own roster (shifts and leave). A shift counts when any part
  of it falls inside the break hours; people on leave are left out.
- HR's recorded step per day: break scheduled, shift moved, outdoor work
  none. The evidence file (PDF, CSV, Excel) is made from the same lists.

## Legal position, without claims
The ministry's midday-break page (mohre.gov.ae, "The Midday Break",
read on 30 November 2026) lists 15 June to 15 September and 12:30 to
15:00 for work under the sun in open places, and names no heat-index
threshold. The page shows that only as a hint "as we read it" beside the
company's setting. The threshold is always the company's own. The PRO
confirms the rule; nothing here is a legal reading or advice.

## Data-protection note
The page names the people scheduled, so it is open to HR and the General
manager only (IT and read-only seats see nothing). The weather port
carries no person data and no location of a person. Nothing is sent out.

## What a real connector needs
The national weather centre's feed (or the client's own provider) behind
`WeatherPort`, with the client's access and a decision on which station
or area represents each site. The page needs no other change. Readings
should be stored with their source and read time if the client wants
them as long-term evidence.
