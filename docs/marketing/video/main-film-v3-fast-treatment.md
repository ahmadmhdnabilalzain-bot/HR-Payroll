# Main film, new treatment ("fast"): targets and beat sheet

30 Nov 2026, evening. This replaces the cut called v2 (`out/MubinFlow_Main_16x9_v2.mp4`). It is a new
treatment, not a polish. Nothing below is rendered until this page is in the repository; the first 25 seconds
are rendered first so the owner can react before the whole film is built.

## 1. The owner's verdict on v2, and what changes

"If I am a company owner I would feel sleepy." Measured on v2: 259 words in 187 s (83 words a minute), 33 beats
of 5.7 s on average, 24 frames a second with about a quarter of the frames repeated, about a dozen features.

| # | The owner said | What changes | How it is checked before sending |
|---|---|---|---|
| 1 | It covers about a tenth of our features | 28 features on screen, each a real screen with demo data (list in section 4) | Count on the cut list; every screen opened on the integration branch |
| 2 | Transitions are slow | Cuts on the beat; whip, push and match cuts of 5 to 8 frames; no dissolve longer than 6 frames | Average shot under 3 s, counted from the cut list |
| 3 | Too much footage; features are not shown inside the scenes | The product is in the scene: real screens on the monitors in the shots, and screens as glass planes floating in the room with a line to the person or object they belong to. Footage never plays alone for more than 2.5 s | Every footage shot carries a screen, a callout or type |
| 4 | It does not feel like 30 frames a second | Everything at a true 30 frames a second: compositions, footage (see section 3), camera moves that never stop | `ffprobe` shows 30; `mpdecimate` keeps at least 97 % of frames |
| 5 | Motion graphics are below the footage | Kinetic type cut to the beat, screens as planes in depth with parallax and focus, counters, a camera that travels through screens, directional blur on fast moves. No flat slide, no still card | A cold viewer marks any shot that looks like a slide |
| 6 | The music is fine | Kept: the same theme and three-note mark, re-timed to the new length | Same stem, new timings |
| 7 | More content | 145 words a minute; about 2 min 30 s; about 60 shots; six product areas instead of one story told slowly | Word count and shot count on the cut list |

What is kept from v2: the question "Why is it this number?", the exact figures, every wording limit, the
film-only warm accent, the working voice and the music.

A point I disagree with, for the record: the 20 to 30 per cent limit on app screens was the house standard set
this morning. This treatment follows the newer instruction (count features shown, do not ration screen time),
which will put real screens in roughly two thirds of the shots. The risk is the opposite failure, a feature
list at speed that nobody remembers. The guard is the spine: one question, asked at 0:10 and answered at
0:55, and one promise, opened at 0:00 and closed at the end.

## 2. Targets

| | v2 | New |
|---|---|---|
| Length | 3:07 | about 2:30 |
| Frame rate | 24, a quarter repeated | 30, under 3 % repeated |
| Voice | 83 words a minute | 140 to 150 |
| Shots | 33, 5.7 s average | about 60, under 3 s average |
| Features on screen | about 12 | 28 |
| Longest footage with nothing on it | 9 s | 2.5 s |
| Stills held | several | none: every plane moves, every frame differs |

## 3. Frame rate, honestly

- Compositions and all designed motion: authored and rendered at 30.
- Footage is 24 frames a second from Higgsfield. It is played 25 % faster, which gives 30 real frames a second
  with no invented frames and suits the faster cut. Optical-flow interpolation is used only where a shot must
  keep its original speed, and is checked for warping on hands and faces.
- Screens are high-resolution captures of the real app (2880 px wide). They are not screen recordings: the app
  itself has almost no motion to record. The motion is the camera over and through the capture, and animated
  marks drawn on top (a highlight sweeping a row, a counter, a cursor). If the owner wants true recordings of
  someone clicking through, that is a different shoot and I would do it at 60 and conform down.
- Fast moves carry directional blur. Easing is never linear.

## 4. The 28 features, and where each screen comes from

Only screens that open with demo data on `claude/integration-wave8`, cross-checked against the Deal Kit
(`docs/sales` on `claude/deal-kit`). "Needs first" means the demo needs an action before the screen fills; the
capture script performs it.

| # | Feature | Screen | State |
|---|---|---|---|
| 1 | One record for each person | People, employee record | Full |
| 2 | Net pay, one figure | Home: AED 933,730.94 | Full |
| 3 | What is missing, before sign-off | Home and pay run: 2 bank details missing | Full |
| 4 | Why this number | Home: lower than September by AED 19,669.06, with reasons | Full |
| 5 | Payroll checks before money moves | Payroll checks: two people paid to one account | Full |
| 6 | Two-person sign-off | Pay run: one signs off, another releases | Needs first: the two fixes |
| 7 | Salary file | Pay run: file 908,430.94 with 25,300.00 held; 933,730.94 after the fixes | Full |
| 8 | Cash to cover payday | Payroll cash-flow forecast: "Cover looks sufficient" | Full |
| 9 | Exit settlement | Final settlement, James Whitfield: AED 191,702.27 | Full |
| 10 | Every figure shows its working | "Why this figure" on the settlement or forecast | Full |
| 11 | Labour-rule reminders | Labour rules | Full |
| 12 | Leaver access review | Access review for leavers: seven systems still open | Full |
| 13 | Books follow payroll | Journal PR-0001: AED 938,680.94 | Needs first: sign-off |
| 14 | Trial balance | Ledger, trial balance | Needs first: sign-off |
| 15 | Supplier bills, second-person sign-off | Supplier payables: six bills | Full |
| 16 | Bank lines matched | Bank reconciliation: "Load and match" | Needs first: load |
| 17 | VAT workings | VAT return workings | Full |
| 18 | Sign-off chain by amount | Purchase order PO-0001 with its route | Waits for the purchase demo data; dropped if not merged |
| 19 | Relationship pipeline | CRM pipeline: open AED 579,000.00 | Full |
| 20 | Weighted forecast | CRM: AED 380,550.00 | Full |
| 21 | Quotation waiting for a second person | Quotation Q-S01: AED 63,000.00 | Full |
| 22 | Hiring pipeline | Recruiting board | Full |
| 23 | Objectives | OKR dashboard | Full |
| 24 | Learning | Learning catalogue (anti-money-laundering refresher, sanctions screening) | Full |
| 25 | Report builder | Report builder | Full |
| 26 | Executive dashboard and variance | Executive dashboard; variance report | Full |
| 27 | Assistant that names its rule | Assistant: "Each answer names the rule it followed" | Full |
| 28 | Audit trail | Audit trail: "Check the chain" | Full |
| + | Arabic and English | The same screen switched to Arabic | To capture; layout to be checked by eye |
| + | Amounts hidden by role | "Hide amounts" on the top bar | To capture |

Left out because the demo cannot show them: entities (group view is off), settlement document (none issued),
warnings (no record on the route), expense claims to ledger (books carry payroll only), website insights (not
connected). They return when the build sessions fill them. Left out by decision: the Emiratisation optimiser
(its page names a regulator's rule), stock and warehouse, retail.

## 5. The product inside the footage

| Clip | What can be done with it | Method |
|---|---|---|
| F05a take 2 (desk from behind, two monitors) | Real screens replace the generated charts on both monitors | Tracked four-corner insert, screen glow kept |
| F05c take 1 (profile, screen at right) | Real screen replaces the blue map | Tracked insert; the shot is cut before the screen leaves frame |
| F17 take 2 (wall calendar, colleague) | A glass plane covers the garbled calendar: the pay calendar from the app | Plane anchored to the wall, follows the pan |
| F24b take 1 (phone in a hand) | Too oblique for an insert; the phone's screen floats up out of the hand as a plane | Plane with a line to the phone |
| F10a, F10b, F27 (people at tables) | Planes beside each person: record, objective, request | Planes with lines to people |
| F02c, F14b (hands, laptop closed, papers) | Paper becomes screen: match cut from the stack of papers to a plane the same shape | Match cut |
| F01, F02a, F31b (city, empty floor) | Type and counters only | Kinetic type |
| F02b, F13, F31a, F05b (backs, walking, phone call) | No screen in shot; used for under 1.5 s as cutaways with type | Cutaway |

Shots that do not exist and are needed (prompts added to `footage-retakes.md`, section "Screen shots"): a
laptop on a desk facing the camera with a bright blank screen; a wall monitor in a meeting room, blank and
bright; a phone held upright facing the camera, blank and bright; a tablet on a boardroom table; the manager
at the desk, three-quarter view, with the monitor readable-size and blank. All locked off, same manager.

## 6. Beat sheet (about 2:30, 30 frames a second)

Voice is about 360 words. Each line below is one or more shots; none is longer than 3 s without a cut or a new
element. F = footage with the product in it; K = kinetic type; P = screens as planes; C = counter.

| Time | Section | Picture | Voice |
|---|---|---|---|
| 0:00 to 0:06 | The promise | F: city, a walk, a hand on a laptop, the floor lighting up; four cuts on four beats, a word slammed on each: Every month. Paid. In full. On time. | Every month, you make a promise to your people. Paid. In full. On time. |
| 0:06 to 0:12 | What is behind it | F: the desk from behind, real screens on both monitors; six labels leave the screens and scatter into the room: Hours. Leave. Visas. Bank details. Loans. Sign-offs. | Behind that promise: hours, leave, visas, bank details, loans, sign-offs. Each in a different place. |
| 0:12 to 0:16 | The question | F: the manager in profile, the pay figure on the screen beside him; K: Why is it this number? C: 933,730.94 rolls and locks | And one question nobody can answer quickly: why is it this number? |
| 0:16 to 0:18 | The name | The wordmark on the three-note mark, drawn in 12 frames | This is MubinFlow. |
| 0:18 to 0:26 | Everything, at speed | P: the camera flies through eight real screens in depth, a label on each: People. Pay. Sign-off. Books. Suppliers. Pipeline. Reports. Assistant. | Your people, your pay, your finance and your controls. One place. In Arabic and English. Every figure explained. |
| 0:26 to 0:40 | People | F: welcome, team at a table, with planes beside each person. P: employee record; leave; documents expiring; hiring pipeline; objectives; learning | It starts with people. One record for each. Leave, documents and visas tracked before they expire. Hiring stage by stage. Objectives and learning from the first day. |
| 0:40 to 1:05 | Payday | F: calendar wall with the pay calendar plane. C: the figure. P: two missing bank details, fixed; payroll checks; the answer with its reasons; cash-flow cover; signature and second name; the salary file leaves | Then payday. One figure. Before anyone signs, what is missing is found, and what needs a second look is shown: two people paid to one account. Why is it this number? The answer is on the page: who left, who joined, what changed. The cash to cover it is checked. One signs off, another releases. And where your bank's channel is connected, the salary file is sent over it. |
| 1:05 to 1:20 | When someone leaves | F: papers squared up, match cut to the settlement. P: settlement 191,702.27 coming apart into its parts; labour-rule reminders; access review with seven systems still open | When someone leaves, the settlement shows its working, line by line. The reminders the labour rules call for are raised. And every system they could open is listed until it is closed. |
| 1:20 to 1:45 | Finance | P: journal 938,680.94; trial balance; supplier bills with a second signature; purchase order and its route; bank lines meeting their matches; VAT workings. F: two people at a table, a plane between them | Your books follow. Payroll posts itself the moment it is signed off. Supplier bills wait for a second person. Purchases follow a sign-off route by amount. Bank lines are matched, and what does not match is left for you to decide. The workings for your VAT return are prepared. |
| 1:45 to 2:00 | Clients | P: pipeline by stage; C: 579,000 open, 380,550 weighted; quotation 63,000 waiting for a second person | Every client relationship has its stage, its value and its chance. The forecast is a figure you can explain. A quotation above the limit waits for a second person. |
| 2:00 to 2:18 | The board | P: executive dashboard; variance; report builder; assistant; audit chain with who, what and when; amounts hidden by role | And for the board: one view. What changed since last month, and why. Build the report you were asked for. Ask in your own words, and each answer names the rule it followed. Every change leaves a trail. And each person sees only what their role allows. |
| 2:18 to 2:30 | The promise kept | F: the manager leaves, the city at dusk. K: The promise has not changed. Keeping it has. Wordmark, the line, Book a meeting with us. | The promise has not changed. Keeping it has. MubinFlow. Everything in its place. Everything in flow. |

Wording limits unchanged: nothing is "approved"; the salary file "is sent" only "where your bank's channel is
connected"; nobody is "paid" by the product; no authority is named; no price; no date; sample data labelled.

## 7. Order of work

1. This page and the screen-shot prompts.
2. First 25 seconds (0:00 to 0:26), rendered and checked for frame rate and repeated frames; path sent at once.
3. Captures for the remaining features; voice; the rest of the film.
4. A cold viewer briefed as a busy bank owner marks where they would stop watching; each mark is fixed.
5. The reels are redone only after the owner accepts this style.

---

# Directions received after the first look (30 Nov, 19:45 to 20:16 UTC), and how they are applied

The owner saw the fast opening: **content fine; cuts now too quick; glitches when screens pass quickly. It must
be smooth and realistic. Pick the middle, and vary the effects.** These directions replace sections 2, 3 and 6
above where they differ.

## A. Rules that now apply to every video

| Subject | Rule | Check |
|---|---|---|
| Pace | Average shot 3.0 to 3.8 s. A shot carrying a screen holds its readable state at least 1.2 s after the move settles | Counted from the cut list |
| Transitions | 12 to 20 frames, eased. Never a 4 to 6 frame snap onto a screen | Cut list names the transition and its length |
| Variety | A palette of twelve transitions (section C). None used more than twice in a film; never the same type or direction twice running | Cut list column |
| Glitches | Screens composited at 1080p or above; no popping or texture swap during a move | Frame-difference spike detector, `mpdecimate`, and a contact sheet of the frames around every cut |
| Frame rate | 30. Footage is conformed from 24 with optical-flow interpolation at normal speed. It is **not** sped up (withdrawn: it changes how people move) | `ffprobe`; `mpdecimate` under 3 % |
| Voice | Continuous from the first second to the last. No gap longer than 0.5 s without voice; no music-only beat. 140 to 150 words a minute | Script check on the word timings |
| Footage | Matches the line being spoken: a payroll line over a payroll office, a contract line over a signing, with that module's screen in the scene. No generic scenery | Beat sheet column "footage subject" |
| Copy | To `copy-standard.md`, with a cold copy review before render | Review record |
| Opening words | No "Paid", no "On time". The slammed words become: Every month, a promise. Every name. Every figure. Before it is sent. | |
| Data | No empty or thin screen. Captures only from routes marked scene-ready in `docs/sales/06-scene-ready-modules.md` (Deal Kit) | Capture log |
| Motion | Per-object motion blur on fast moves; real in-app motion where it exists (drawers opening, counters, the sign-off chain stepping) | |
| Music | The same theme, re-cut so cuts land on its beats | |
| End | Every video ends on the new logo reveal (section F) | |

## B. The main film is the bank's film, and covers every module a bank would use

Length may grow to 3:00. One block per module, each with its main features on real screens, and the
footage subject that goes with the line.

| Block | Features to show | Footage subject | Screens |
|---|---|---|---|
| People and time | Records, contracts and documents, attendance and device punches, work from home, leave, overtime | A branch floor at opening time; a badge at a reader | Ready except attendance and work from home (to capture) |
| Payroll | The run and the figure, what is missing, payroll checks, why this number, cash-flow cover, two-person sign-off, salary file, loans, payslips | The payroll office before payday; two people at one screen | Ready |
| Leaving and discipline | Exit settlement, labour-rule reminders, warnings, leaver access review | A handover across a desk | Warnings waits for demo data |
| Government and PRO | PRO transactions, the share portal, Emiratisation plan | Passport and papers on a desk (retake without a crest) | To capture; the optimiser page names a regulator, so only its plan figures are shown, as a label |
| Hiring and talent | Requisition, pipeline, interview, offer, onboarding, objectives, learning, performance | An interview across a table | Ready |
| Finance | Journals, trial balance, month-end, VAT workings, bank reconciliation, expense claims, payables, entities, audit trail | A finance desk with two monitors | Reconciliation, expense claims and entities wait for demo data |
| Procurement | Requisition, sign-off chain by amount, order, receipt, three-way match | A delivery signed for at a branch | Waits for the purchase demo data |
| Clients | Relationship pipeline, forecast, quotation and sign-off | A relationship manager with a client | Ready |
| Customer service | Complaints and requests, SLA timers, escalation, internal service desk | A service desk, a headset | From `claude/build-helpdesk` once in the release line |
| Contracts | Register, renewals and notice reminders, sign-off | A contract being signed | From `claude/build-contracts-pos` once in the release line |
| Insight | Executive dashboard, variance, report builder, intelligence desk, assistant with "Rules used" | A boardroom, a wall display | Ready |
| Control | Access by role, masked amounts, audit chain, Arabic and English | A door reader; a screen switching language | Ready |

Footage that exists covers about half of these subjects. The rest is added to the single retake list in
`footage-retakes.md` (section "Subjects by module").

## C. Transition palette

1 match cut on shape (paper to screen, monitor to plane) · 2 match cut on colour or light · 3 object-led wipe (a
person or a door crosses frame) · 4 push through the screen into the next scene · 5 rack-focus dissolve · 6
parallax slide (four directions) · 7 light sweep · 8 glass refraction · 9 scale-through · 10 split screen · 11
number-to-number morph · 12 camera whip with motion blur · 13 masked reveal following a hand. Each cut in the
cut list names one. Morph shots that the compositor cannot make convincingly are candidates for Higgsfield.

## D. The six reels are general purpose (not bank-framed)

For the company's Instagram, later Facebook and LinkedIn. 9:16, 60 s, 12 to 18 features each, same rules as
section A. They may show stock, warehouse, point of sale, subscriptions, manufacturing, marketing, helpdesk and
contracts where built and filled. Lists below are the starting lists to verify against the scene-ready file.

| Reel | Features |
|---|---|
| 1 HR and Payroll | People records · attendance and device punches · work from home · leave and balances · overtime · payroll run and the pay answer · salary file · payroll checks · Emiratisation plan · PRO transactions and share portal · contracts and documents · exit settlement · warnings · loans and advances · payslips · entities |
| 2 CRM and Sales | Leads · pipeline · forecast · quotations and sign-off · sales invoicing · follow-up reminders · customer timeline · targets · customer service: complaints and requests, SLA timers, escalation, satisfaction, internal service desk |
| 3 Purchase and Inventory | Requisitions · sign-off chain · orders · receipts · three-way match · supplier bills · ageing · assets · stock locations, transfers, reorder · contracts: register, renewals and notice reminders, sign-off |
| 4 Finance and Bookkeeping | Journals · trial balance · periods and month-end · VAT · bank reconciliation · expense claims to ledger · payables · entities · audit trail |
| 5 Hiring and Talent | Requisitions · job posts · candidates · interviews · offers · onboarding · probation · learning · performance cycles · KPI |
| 6 Insights and Reports | Dashboards · report builder · intelligence desk · ask your data · "Rules used" · access and masking · security |

The first 20 to 30 s of reel 1 is sent early. Each reel has a caption in English and Arabic and five hashtags
in `docs/marketing/video/posts/`.

## E. New video: the platform overview

60 to 90 s, 16:9 and 9:16. Opening line as the owner wrote it (see `copy-standard.md` section 4 for the note
and the alternative). Then every scene-ready module in turn: the module's name as the headline, three to five
short feature lines under it, its real screen behind. Fast and rhythmic; features are named, not explained.

## F. Logo reveal

A reusable sting of 4 to 6 s that ends every video, and a 1.5 s bug. 3D with real light and depth, ink, paper
and grey with the one warm accent, sound designed to the frame (impact, rise, resolve), English and Arabic,
16:9 and 9:16. Spelling from `src/brand.ts`. Three directions are shown as stills in `logo-reveal.md`, one is
chosen with a critique, then rendered.

## G. Order of work

1. `copy-standard.md` (done) and the logo directions.
2. Main film for the bank: a 30 to 45 s section in the new rhythm first, sent as soon as it passes the checks.
3. Platform overview. 4. The six reels. Captures of thin screens wait for the scene-ready file.
