# Duplicate-work radar (a connector port)

Status: demo scene with a labelled demo adapter. Written 30 Nov 2026.
LEDGER 24k: design the port, build when accounts exist. Route
`#/desk/dup-work`, module `desk-dupwork`, nav area `desk.dup-work`, code in
`apps/web/src/desk/dupwork/`.

## 1. Purpose

Two teams sometimes start the same piece of work in a work tracker (a
tool such as Notion or Jira) without knowing. The radar lists POSSIBLE
overlap between TEAMS by comparing item titles, so a person can book a
short talk. It is a question to ask. It is never a finding and never a
score of a person.

## 2. Data read

The port (`WorkTrackerPort`, `port.ts`) returns, per item, ONLY: item id,
tracker label, team (department) label, title, created date, status. It
returns no description, no comment, no attachment and NO assignee or
author: a team is the smallest unit, so the radar cannot profile a
person. A unit test pins both adapters to exactly these keys.

Two adapters sit behind the port:

- Demo adapter: FICTIONAL items from two sample trackers, labelled
  "Demo adapter" in English and Arabic on the screen.
- "This app's tasks": the demo company's own open tasks. The team is the
  assignee's department; the assignee is dropped before the radar reads
  the item. Tasks the radar's own "talk" step booked are left out.

## 3. The rule (deterministic, explained)

1. Read items that are not done, have a team and were created by today.
2. Normalise each title: lower case, split on anything that is not a
   letter or a digit, drop one-letter words and the listed stop words
   (English), keep each word once.
3. For two items of DIFFERENT teams: shared = words in both; union =
   words in either; overlap = shared x 100 / union, rounded to a whole
   percent.
4. List the pair "to look at" when shared is at least 2 and
   shared x 100 >= setting x union (whole numbers).
5. The setting is a COMPANY-ENTERED value (percent, 10 to 100). 50 is
   only the starting value and is shown as such; once the company saves
   one it reads "Set by your company".

Every figure has a "Why this figure" drawer: the two word lists, the
shared words, the union arithmetic, the setting and the verdict.

## 4. Actions (proposals only)

- Book a talk: one task for the first team's manager (else the person
  booking), naming both teams, both titles and the shared words, ending
  "This is a question, not a finding."
- Not a duplicate: marks the pair; it leaves the list to look at.
- Save the setting.

Each action goes through the desk log (undo toast, audit line). Audit
words carry no name, id, note or number. Nothing is merged, closed or
changed in a tracker. No pay, no cost and no headline figure is touched.

## 5. Seats

HR and the General manager only (not read-only, not IT): the screen
lists the company's own task titles, which may mention anything.

## 6. Legal position (no claim)

This spec makes no legal claim. It does not state that the feature is
lawful, compliant or accepted by any authority. We read no legal source
for it. Whether comparing work-item titles is acceptable in a given
company, and what the staff must be told, is for the company and its
counsel to decide.

## 7. Data-protection note

Titles are free text typed by people and can contain a name. The
contract keeps assignees, authors, comments and descriptions out, and the
audit trail never carries a title. The radar still shows titles to the
two office seats, so a real adapter should be limited to boards the
company chooses, and the company should say so in its own notice to staff.
No ranking, no per-person count and no export of a person exists.

## 8. What a real connector needs

- The account: the company's own workspace (for example a Notion or
  Jira site) and a person who can create an integration there.
- The scopes: read of item id, title, team or project, created date and
  status on the chosen boards only. No comment, description, attachment,
  user or profile scope; no write scope.
- Contract limits: the adapter must map the tracker's team or project to
  a department label, drop every other field before returning, return
  nothing from private pages or direct messages, and keep no copy beyond
  the page's own read. Rate limits and paging are the adapter's job.
- A way for the company to choose boards and to switch the module off
  (`modules["desk-dupwork"].enabled`).
