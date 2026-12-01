# Deal kit (docs/sales)

INTERNAL. For the owner, to win two or three UAE client deals. Docs
only: no product code, no deployment, no Render access, no pull
request. First written on branch `claude/deal-kit` (from
`claude/integration-wave8`) on 30 Nov 2026; brought up to date on branch
`claude/deal-kit-stage1` (the stage-1 build, commit `348d818f`) on 1 Dec
2026, by opening the addresses in the built web app. The sales PDF
(`pdf/MubinFlow-vs-Keka.pdf`, 10 pages, a checkbox comparison) is built by
`pdf-src/build_vs.py` from `pdf-src/features.json` (one record per capability, with
status live / handover / planned and Keka sources); `BUILD-LEDGER.md` lists the rows
marked * (not live today) for the owner; the source of every Keka cell is in
`keka-matrix-final.md`; the numbered Markdown files stay the salesman's guide.

| File | What it is |
|---|---|
| `01-demo-script-20min.md` | 20-minute demo for an owner or general manager: click-by-click steps on the real screens, six stories (one per module group), headline figures card, recovery card, optional live Purchase walk (Appendix A), and the list of what could not be reproduced. |
| `02-module-group-sheets.md` | One page per module group: what the owner sees, the pain it removes, three screens to show, what to say and not say, status. |
| `03-objection-handling.md` | Answers for owners and finance heads using only what exists; says plainly where the repo does not support a claim. |
| `04-pilot-offer-outline.md` | Pilot scope, weeks (indicative), what the client provides, gates, no prices. |
| `05-demo-gaps.md` | Thirteen empty, thin or misleading screens, ranked by harm to a live demo, with a route to a build session. |
| `06-scene-ready-modules.md` | For the social reels: which screens opened clean, which need a look first and which are closed or not in stage 1, sorted by group (rebuilt on 1 Dec 2026 from a page-by-page script run). |
| `07-what-not-to-click.md` | One page for next to the laptop: figures that change, buttons and addresses that trip people, screens to leave closed. |

## House rules applied

UAE only. British spelling. No price, no promised date, no reference
customer. Never the word that sign-off replaces: the words are sign off,
book, decline. Another product is never named; the phrase is "your
current system". No claim of compliance, certification or acceptance by
any authority or bank. Fictional data only (Zarqan Demo Bank). Only
screens that open on this branch are described.

## How it was verified

1. Built the app from this branch (`vite build`, preview on port 4311).
2. Opened each screen named in the kit as the right person (HR manager,
   General manager, IT manager, employee, team manager) with a browser
   script, and read the text on screen. The headline figures were read
   off Home, the pay run, the settlement, the hiring budget, CRM and
   stock pages: net 933,730.94; October against September -19,669.06
   (true minus sign); file 908,430.94 with 25,300.00 held (then
   933,730.94 after the two fixes); leaver 191,702.27.
3. Drove the real story in one tab: fix two bank details, sign off as a
   second person, then re-read every Finance page (they fill only after
   sign-off).
4. Ran the existing automated checks for Purchase, Stock, CRM, Hiring,
   Insights, Payables, Ledger, Books, Reconciliation and Sales on the
   desktop project: 27 of 28 passed. The one failure (a Hiring sign-off
   chain) is gap 11.
5. Read the repo's own notes for the claims in the objection sheet:
   `docs/ops/hosting-and-residency.md`,
   `docs/ops/security-review-2026-11-30.md`, `docs/legal/register.md`.

Not verified: the opening film, the phone layout, Arabic layout, the
contents of downloaded files.

## Decisions taken (conservative defaults; nobody was available to ask)

1. **Data residency.** The repo does not support "your data stays in
   the UAE". The kit says the client chooses (hosted in the UAE by the
   provider it picks, or its own server), records its own statement on
   the Data residency page, and confirms the location with its provider
   in writing. No provider is named. (The alternative, a blanket UAE
   claim, was rejected.)
2. **Real data.** The repo says the demonstration host is not for client
   data and the browser app has no real sign-in yet (security review
   finding F1). The pilot therefore starts on sample or masked records
   and real records wait for gate G0. This is the most important item
   for the controller: it may need to move before a client signs.
3. **Security answers** quote the in-house review as it stands,
   including "not independent" and "independent testing is planned",
   and never use the words bank-grade, ISO, SOC or penetration tested.
4. **No references, no price, no dates, no "free".** If asked, the kit
   says "we agree that in the pilot conversation".
5. **Pilot length** is written in weeks and labelled indicative, as the
   brief asks for weeks and forbids promised dates.
6. **CRM template switch is shown, not performed.** Four templates are
   shown; the switch was not walked to its end, so the live script does
   not do it.
7. **Navigation.** Because the first row of the search bar can land on
   the Reports list, the script tells the presenter to click the row
   with the page name (and gives addresses as backup). See gap 1.
8. **Purchase.** On the stage-1 build Purchase starts filled; the kit
   keeps Appendix A as an optional live walk (about 8 minutes). See
   gap 3.
9. **The sample is a bank.** The kit tells the presenter to say so in
   the first minute instead of hiding it. See gap 7.
10. **Sign-off wording.** Where a route address contains the banned word
    the address is described by its tab name instead.
11. **Advisor.** No advisor tool was available in this session; an
    independent reviewer was run on the documents instead (see the
    report to the controller).
12. **Older sales material** (`docs/marketing`, `docs/demo`) was read
    but not reused, because it names other products or predates this
    branch. `docs/demo/2026-11-27-click-script.md` is the bank meeting
    script and remains valid for its own steps.
