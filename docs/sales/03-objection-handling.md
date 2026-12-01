# Objection handling for owners and finance heads

INTERNAL. Every answer below uses only what exists on branch
`claude/deal-kit-stage1` (the stage-1 build): the screens named here were
re-opened on 1 Dec 2026, and the repo notes are unchanged. An answer is a
screen you can open, or a line in
the repo's own notes (named in brackets). Where the repo does not
support a claim, the answer says so and gives the honest line instead.

## Ground rules

1. Never say compliant, certified, accredited, guaranteed, or accepted
   by any authority, bank or body. The product itself says "Rules as we
   read them" on its screens. Say "as we read the law, and we will
   confirm it with you".
2. Never name another product. Say "your current system".
3. Never quote a price, a start date or a delivery date. Say: "We agree
   that in the pilot conversation."
4. Never name another customer or imply there is one. If asked for a
   reference: "I will not show you another company's data. The pilot is
   how you see it on yours."
5. The demonstration is not a place for real records. The repo's note
   says so in as many words: "The demonstration host is not for client
   data" [docs/ops/hosting-and-residency.md]. Never invite a client to
   type real staff or pay records into it.
6. If the answer is "not in today's demo": "This is a demo, not all
   workflows will run." Then show the nearest solid screen.

---

## A. Questions about data and security (owner and finance head)

### A1. "Does our data stay in the UAE?"

Checked against the repo (notes dated 30 Nov 2026; the Data residency page
was re-opened on 1 Dec 2026): the repo does NOT support the
claim "your data stays in the UAE". Do not make it.

**Say.** "Where your data is kept is your choice and your statement. The
product can run in two ways: hosted in the UAE by the provider you
choose, or on your own server. You confirm with that provider, in
writing, where the data is held, and backups stay where you say the
data stays. The product has a Data residency page where your company
records its own statement, with who recorded it and when. It does not
move or check anything, and we do not vouch for any provider's
location."
**Show.** Search "data residency" (`#/residency`): current setting "Not
stated", the two options ("Hosted in the UAE by the company's chosen
provider", "On the company's own server"), and the line "It does not
move data, check a place, or say anything about a hosting provider or a
law." [apps/web, docs/ops/hosting-and-residency.md]
**Do not say.** "UAE-hosted by us", "our data centre", the name of any
provider, "compliant with the data protection law".
**If pressed.** "We will put the hosting questions in the pilot plan
and you decide the shape with your own adviser."

### A2. "Is it secure? Is it certified?"

**Say.** "We have not been certified and no outside body has tested it
yet. We wrote an in-house review that maps the usual security questions
to the code and the tests, and it lists what is built, what is left to
the deployment, what is not built and what is planned. Independent
testing is planned and is not claimed." (The same line is on the
product's own page.)
**Show.** Search "security review" (`#/security-review`): "This is an
in-house review and a mapping. It is not a certification and no
authority or bank has accepted it." Rows by status: Built and tested
13, Built (deployment sets the value) 3, Deployment only 4, Not built
3, Planned 2.
**What exists, per that review (server code and tests).** Passwords of
at least 12 characters, lock after five wrong tries for 15 minutes;
a second-step code for money and access routes; each company's rows
separated in the database; sensitive fields encrypted; a hash-chained
audit trail whose tables refuse edits; security headers on every
answer. [docs/ops/security-review-2026-11-30.md]
**Be straight about the limits (the same note lists them).** No outside
penetration test has been done; a server session has no idle timeout
yet; backups are not encrypted or scheduled by default; the audit
chain is anchored only in its own database. Do not volunteer the list,
but never contradict it.
**Do not say.** "Bank-grade", "ISO", "SOC", "penetration tested",
"passes audits".

### A3. "Can we start with our real data now?"

**Say.** "Not on the demonstration. What you see here is a browser demo
on invented data. The controls that protect real records live in the
server, and the review's first finding is that the browser app must be
connected to the server's sign-in before any real data is entered. So
the pilot starts on your structure with sample or scrambled records,
and real records come only when that connection and your hosting
choice are in place." [security review F1]
**Do not say.** "Yes, you can load your payroll today."
**Controller note.** This is a gate for the pilot (see
`04-pilot-offer-outline.md`, gate G0).

### A4. "Who can see salaries? Our IT person has admin rights."

**Say.** "Each person sees what their job allows. The IT seat sees no
pay at all."
**Show.** Sign in as "VR IT manager Vikram Rao" (person menu): Home
shows connections, API keys, data import and the audit chain, and no
amounts; open `#/pay-run/review` and it reads "This page is for HR".
Switch back to the General manager. Also press "Hide amounts" in the
top bar: every figure on every page masks (used when screen-sharing).
**Do not say.** That this is enforced on real data in the demo (the
demo switches people on screen; the server enforces in a real set-up,
A3).

### A5. "Can somebody change a number and hide it?"

**Say.** "Every action is written to an audit trail; each entry is
linked to the one before it by a fingerprint. If an entry is edited or
removed the check shows it. The check detects a change; it does not
prevent one, and it is not a legal proof."
**Show.** `#/reports/audit`: "Check the chain" (all entries fit), "Edit
one entry", "Check the chain" ("Chain broken at entry 11"). The
server-side chain has a known limit: the same database holds the chain
(security review F4).
**Do not say.** "Tamper-proof".

### A6. "Who signs what? Can one person do everything?"

**Say.** "No. The person who prepares a pay run cannot sign it off. A
different person signs every supplier bill, payment batch, journal
change, quotation and requisition. The signing route for each is a
setting you control."
**Show.** Story 1 step 1.3 (HR prepares, the General manager signs);
`#/setup/who-signs` for the routes; Purchase settings
(`#/purchase/settings`: "A net amount to try" shows who would sign).
**Do not say.** That the signing routes are your routes (they are the
sample's until you set yours).

### A7. "What if we want to leave? Is our data trapped?"

**Say.** "Reports download as a spreadsheet or a PDF. The journal
export gives your posted journals as a file for your own records and
auditors, in CSV or Excel, with a checksum row and an export log. There
is also an open interface with keys, scopes and signed webhooks for the
IT seat."
**Show.** `#/ledger/journals` after the pay run is signed off, then
`#/ledger/export` ("Download CSV", "Download Excel", "Export log").
Reports have "Download PDF" and "Download".
**Do not say.** That every record in the product has an export file;
say what you showed.

---

## B. Questions about law and authorities (owner and finance head)

### B1. "Is the salary file WPS compliant? Will the bank accept it?"

**Say.** "We build the salary file in the layout the sample bank uses in
the demo, and check the layout and every account before it leaves. Your bank checks it
again when you upload it. We do not send money and we do not say any
authority or bank has accepted our file."
**Show.** `#/pay-run/pay`: "Ready to upload to Zarqan Demo Bank. Not
confirmed by a bank test." "63 lines: 31 salary, 31 allowance, 1
control", "No problems found in the file".
**Do not say.** "WPS compliant", "accepted by MOHRE", "the bank has cleared it".

### B2. "Is gratuity calculated right?"

**Say.** "Every figure shows its working. The screen names the article
it follows, as we read the law, and says plainly where a rule is our
working rule because the law is silent. Please check it by hand against
your own case." Ask how their current system counts the days.
**Show.** Settlement for James Whitfield (
`#/pay-run/settlements/emp-014`): gratuity AED 173,928.08, the working, the limit "not
reached", "Rules used" with sources.
**Do not say.** "Correct under the law", "compliant".

### B3. "What about pension, GPSSA and DEWS?"

**Say.** "Today the demo shows pension for UAE nationals as not
included, and says so on the page: the rate must be confirmed with the
fund before payroll. We will not show you a number we have not
confirmed."
**Show.** Home note: "Net pay excludes pension for the 14 UAE nationals;
to be set up once the fund is confirmed." Pay run, "Why this number":
"Not worked out here ... Not included in this figure."
**Do not say.** That pension is calculated or filed.

### B4. "VAT, corporate tax, e-invoicing: do you file for us?"

**Say.** "No. The product prepares workings for a person to review.
Nothing is sent to the authority. A named person types the figures into
the authority's portal. E-invoicing is a readiness check and an import
and export of files, not a submission."
**Show.** `#/taxreturns/vat`: "Prepared for filing: nothing here is sent
to the authority", "Payable tax (Box 14): Not complete yet", input tax
"Not decided yet" (a person decides, never the product). Avoid the Box
1 figure (gap 6). `#/einvoice`.
**Do not say.** "FTA compliant", "files your return", "e-invoicing
ready for the authority".

### B5. "Emiratisation: do you keep us within the targets?"

**Say.** "The product counts headcount by nationality and shows what a
hire or a leaver changes against the target you set. The target is your
own setting; it is not a legal finding and no fine is worked out."
**Show.** `#/people/recruiting/reports`, Emiratisation block ("14 of 30,
46.7%"), and the page line "The target is the bank's own setting, to
confirm with the bank. It is not a legal finding" (read "bank" as
"your company"; gap 7).
**Do not say.** "You will meet the quota."

---

## C. Questions about fit and change (owner)

### C1. "We already have a system. Why switch?"

**Say.** "I would not ask you to take my word. The product can run your
October next to your current system's October and list every person
whose pay differs, with the likely cause."
**Show.** Setup, "Compare old payroll" (`#/setup/migration/parallel`):
"Parallel run: October. Our run against your current system. 12 people
in the file: 6 match exactly, 6 differ, 6 of them with a likely cause"
(for example a leaver paid the whole month because the old system has no
leaving date; a loan instalment taken in full above the deduction
limit). The figures are invented; the "old system" is a fictional file.
**Do not say.** That your current system is wrong. Say "your current
system treats these cases differently; you decide which is right".
**Ask.** "Which of those cases happened to you last year?"

### C2. "How do we get our staff and balances in?"

**Say.** "From a file. You try it as a dry run first, in your browser;
nothing is uploaded and nothing is written until you commit a batch,
and a batch can be rolled back."
**Show.** `#/dimport`: "People file", "Opening balances file", "Nothing
is uploaded. Try it as a dry run first". **Do not say.** That your
format is already mapped; the mapping is the pilot's first week.

### C3. "Does it work in Arabic and on a phone?"

**Say.** "Arabic, right to left, is there (the "العربية" button in the
top bar). The Arabic text has been checked by an automated method and
has not yet been reviewed by a native speaker; the page says so. On a
phone it runs in the phone's browser, with the same layout rules."
**Do not say.** "Native Arabic", "an app on the App Store" or "on Google
Play".

### C4. "Can it pay our staff directly through the bank?"

**Say.** "Not today. It prepares and checks the salary file and you
upload it as you do now. The bank channel in the demo is labelled Demo
and is not a bank payment."
**Do not say.** That payments leave the product.

### C5. "Is it only for HR? We need sales, buying and books."

**Say.** "The six groups you saw share one set of people and one trail
of sign-offs. The depth differs by group: payroll and HR are the
deepest, finance, sales, purchase and stock are working but smaller in
the sample, and insights are a set of demo-source dashboards until you
connect your own accounts." (Honest; follow with the group you care
about.)
**Do not say.** That each group replaces a specialist product.

### C6. "Can you customise it for our industry?"

**Say.** "Sales stages, fields and rules are data in a template; there
are four to choose from today (General sales, Trading and materials,
Bank products desk, Insurer sales and renewals), and a new kind of
client is a new template. Day rules, shifts and sign-off routes are
settings you own."
**Show.** `#/crm/templates` (do not switch it in the meeting).
**Do not say.** That your industry's template exists unless it is on
that list.

---

## D. Commercial pushback (owner)

| Objection | Say | Do not say |
|---|---|---|
| "How much?" | "I would rather show you the pilot first. We agree the commercial terms with you after you have seen it on your structure." | Any figure or band. |
| "How long until we are live?" | "That depends on your data and your hosting choice. We set the length together in the pilot plan; we do not promise dates today." | A date or a number of days. |
| "Who else uses it?" | "I will not show you another company's data. The pilot is how you see it on yours." | A customer name, a count, a logo. |
| "What if you stop supporting it?" | "You keep your exports: reports, the journal file, and the open interface. We will agree continuity terms in the pilot conversation." | A guarantee of continuity. |
| "Can you build X for us?" | "Tell me the case. If it is not on the screens today I will say so and note it; I will not promise it." | A feature that is not shown. |
| "Send me a brochure." | "I will send a one-page outline of the pilot, not a brochure." | Any older marketing sheet that names other products or makes claims this page forbids. |

---

## E. When you cannot answer

Say: "I do not know that yet. I will find out and come back to you in
writing." Write the question on `05-demo-gaps.md` as a new line with
the date. Never fill a silence with a claim.

## What this page checked and what it did not

Checked by reading the repo's own notes (hosting and residency note,
in-house security review of 2026-11-30, legal register) and by opening
each screen named above on this branch. Not checked: any statement of
law (the legal register itself says nobody can certify UAE law); any
hosting provider's location (none is named in the repo); the real
server behaviour (the demo does not call it).

The phone layout and the Arabic screens were not re-checked on 1 Dec 2026 (answer C3 rests on the earlier reading).
