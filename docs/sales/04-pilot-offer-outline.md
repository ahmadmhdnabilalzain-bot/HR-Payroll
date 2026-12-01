# Pilot offer outline

INTERNAL working outline. Say it in conversation; send the client only a
tidy version of sections 1 to 6 once the controller has cleared the
gates in section 7. No prices, no dates, no promises: lengths are in
weeks and are the planned shape of the work, not a commitment.

Checked against the stage-1 build on 1 Dec 2026: the "Compare old payroll" page (`#/setup/migration/parallel`) opens with 12 people in the file, 6 matching exactly, 6 differing and a likely cause for 6; the Data residency and Security review pages read as described. No other screen claim in this outline was changed.

## 1. The offer in three sentences

"We set the product up on your structure and run one of your past
months beside your current system, so you see every difference and its
likely cause. You choose one more area to try, such as finance, sales
or purchasing. At the end you decide, with your own numbers in front of
you, whether to go further."

## 2. Why this shape (decisions behind it)

- The strongest thing the product does today is the parallel run
  (Setup, "Compare old payroll": 12 invented people, 6 match, 6 differ,
  each difference with a likely cause). It lets the owner judge on
  their own cases instead of on our word.
- The repo's own notes say the demonstration host is not for client
  data and that the browser app must be connected to the server's
  sign-in before real data is entered [docs/ops/hosting-and-residency.md;
  docs/ops/security-review-2026-11-30.md, finding F1]. So the pilot
  cannot start by loading real staff or pay records. It starts on the
  client's structure with sample or masked records, and real records
  wait for gate G0.
- No other product is named and no customer is quoted.

## 3. Scope

**In scope (the pilot always includes group 1).**

| # | Group | What the pilot does |
|---|---|---|
| 1 | HR and Payroll | Set up the company: departments, cost centres, pay elements, leave and day rules, sign-off routes. Run one past month beside the client's current system with "Compare old payroll". Walk the pay run, sign-off, salary file check and one leaver settlement. |
| 2 | One chosen group | Finance and Bookkeeping, or CRM and Sales, or Purchase and Inventory, or Hiring and Talent, or Insights and Reports. Set up on the client's structure and run its core story. |

**Out of scope for the pilot (say it before they ask).**
- Uploading a salary file to a bank, or any payment. The product does
  not send money.
- Filing anything with any authority; VAT and corporate tax pages
  are workings for a person to review.
- Live bank feeds, live social accounts, messaging channels (the demo
  channels are labelled Demo and send nothing).
- Real staff or pay records, until gate G0 is cleared in writing.
- A native-speaker review of the Arabic text (not yet done).
- A phone app from an app store (use the phone's browser).
- Any statement that the product, a result or a file is compliant,
  certified, or accepted by an authority or bank.

## 4. Planned shape in weeks (indicative; no calendar dates)

| Week | What happens | Output |
|---|---|---|
| Before week 1 | Pilot conversation with the owner and the finance head. Agree the second group, the success list (section 6) and who does what. Gate G0 and G1 are discussed. | One page both sides can read. |
| Week 1 | Collect the inputs (section 5). Set up structure, pay elements, leave and day rules, sign-off routes and, for the chosen group, its template or chart. Check the result with HR. | A pilot copy on the client's structure; a list of questions where a rule was unclear. |
| Weeks 2 and 3 | Parallel run of one past month. Walk the differences person by person with HR and finance. Run the chosen group's core story on the client's data shape. Fix set-up mistakes; log every case where the product does something the client does not want. | The parallel-run list with the likely cause of each difference; an issue log. |
| Week 4 | Review meeting with the owner and finance head, against the success list. Record what the client would change. Agree the next step or stop. | A short written summary; a yes, a no, or a list of what must change first. |

If inputs arrive late the weeks move; nobody is promised a finish.

## 5. What we need from the client

| Need | From whom | Why |
|---|---|---|
| A named sponsor (the owner or general manager) who attends the start and the review | Owner | A decision at the end, not a drift. |
| One HR or payroll contact, about two hours a week | HR | Pay elements, rules, differences. |
| One finance contact, about two hours a week, if finance, purchase or sales is chosen | Finance head | Chart of accounts, sign-off routes, suppliers. |
| One IT contact for the hosting and sign-in questions | IT | Gate G0. |
| The staff structure: departments, cost centres, grades, sign-off chain, with names masked or replaced by codes if the client prefers | HR | Set-up. |
| One past month's payroll output from the current system, at the masking level the client is content with | HR | The parallel run. |
| Pay elements, leave and attendance policy, overtime and weekend rules | HR | Set-up. |
| For finance: chart of accounts, supplier list, signing limits | Finance | Set-up. |
| For sales: the stages and offer types the client uses today | Sales lead | Template. |
| For purchase: sign-off limits and cost centres | Finance | Routes. |
| The client's own written choice of hosting shape (hosted in the UAE by the provider the client chooses, or the client's own server) and who confirms the location in writing | Owner, IT | Gate G1. |
| A short list of "must work" cases, in the client's words | Owner | The success list. |

## 6. The success list (written by the client, agreed before week 1)

Examples to offer, never to promise a result:
- Every difference in the parallel run is explained by a cause the HR
  contact accepts, or is logged as something the product must change.
- The owner can answer "can this month be paid, and what is my next
  step" from Home without asking HR.
- Every signing route the client uses today is set up and a second
  person signs each one.
- For the chosen group, the client's own core case runs from start to
  finish.
The review meeting scores each line: met, partly met, not met, with the
reason.

## 7. Gates before anything real starts (internal, controller to clear)

| Gate | Condition | Why |
|---|---|---|
| G0 | The browser app is connected to the server's sign-in and the hosting shape in place; the security review's finding F1 is closed. | The repo says the demonstration host must not hold client data. |
| G1 | The client has chosen and named its hosting shape in writing, and recorded its own statement on the Data residency page. | The product does not state where data is; the client does. |
| G2 | The client has said in writing what masking level it accepts for the sample records. | Their data, their decision. |
| G3 | The controller has confirmed which modules are switched on in the pilot copy and that the chosen group's demo gaps (`05-demo-gaps.md`) are fixed or avoided. | No surprises in week 2. |
| G4 | Nobody has promised price, date or an authority's acceptance in any message. | House rules. |

Until G0 is cleared, week 1 and the parallel run use masked or sample
records only.

## 8. How to say it in the room

"Here is what I suggest, and you can say no to any part. We pick one
area besides payroll. We take your structure, not your people's real
records, and we run one of your past months beside your current system.
You get the list of every difference and the likely cause. At the end of
a pilot length we set together you tell us, against a list you wrote,
whether this is worth going further. I will send you a one-page
outline. Who else should read it?"

## 9. After the pilot

A commercial conversation (terms agreed with the client then; nothing
is stated here). If the answer is yes: the real set-up plan, hosting
confirmation, and real data only after G0. If the answer is no: a
written summary of what was missing, which goes to the controller.

## 10. Decisions taken (conservative defaults; nobody was available to ask)

1. Pilot length shown as "about four weeks of work" in weeks, labelled
   indicative, with no calendar date. (Alternative: no length at all;
   rejected because the brief asks for weeks.)
2. Real data is held back until gate G0, because the repo says so.
   (Alternative: pilot on real data on the demonstration host;
   rejected as against the repo's own note.)
3. The pilot always includes HR and Payroll and its parallel run,
   because it is the strongest verified screen. The second group is the
   client's choice.
4. No word about price or "free" anywhere, including the
   spoken script.
5. No customer reference is offered.
