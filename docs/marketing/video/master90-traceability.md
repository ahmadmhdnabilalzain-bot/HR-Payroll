# 90-second master: traceability to the strategy

Acceptance spec: `MubinFlow_Product_Launch_Video_Strategy_v2.md` (same folder). Stills:
`media/launch-film-v3/stills/master90/NN-SS-slug.png`. Shot list: `media/launch-film-v3/kit/src/master90/shots.ts`.
Checked on 30 Nov 2026 against the strategy text, row by row, with every still viewed at 1280x720.

Status words: **Met** (visible in the still, checked against the strategy text). **Partial** (shown, but not
exactly as written; the difference is stated). **Motion** (a movement, a sound or a transition: it cannot be
judged in a still and is checked at the animatic). **Gap** (not in the film yet; the owner decides).
**Not started**. Nothing below is called done because it was built; only because its row was checked.

## Whole-film rules (strategy sections 2, 3, 7, 8)

| Requirement | Evidence | Status |
|---|---|---|
| Nine scenes at the strategy timecodes, 90 s, 24 fps | `vo.json`: 2,160 frames; scene starts 0, 6, 13, 24, 37, 53, 62, 72, 82 s | Met |
| Voice: about 165 words, am_fenrir, separate stem | 164 words, 32 lines, text identical to the strategy's nine voice blocks; stem regenerated after Gate 1 | Met (text and timing); stem Motion |
| Shots change every 2 to 4 s, nothing static over 2 s | 50 shots, 1.0 to 4.4 s; the longest (22, 29, 42, 50) need in-shot movement | Partial: 34 shots are under 2 s, faster than the strategy's rule; see open point 1 |
| Ink `#10151c`, paper `#f4f6f8`, cool greys | `kit/src/master90/theme.ts` | Met |
| One film-only warm accent `#F0B65A` | Line head, one highlight ring, one underline, payday tick, chain node dots | Met; ledger entry still to be written (strategy section 2) |
| Colour in product screens only as system state | Amber, green and red dots are the product's own, in captures | Met |
| Wordmark: the real vector, Montserrat Bold + Light | `kit/public/brand/mubinflow-wordmark-paper.svg`, stills 08, 49, 50 | Met |
| Type cards of at most five words | Scene cards 01, 02, 03, 05, 07, 08 comply. Scene 04 (11 words) and 06 (8 words) are the strategy's own copy | Partial: the strategy's rule and its own copy disagree; see open point 2 |
| *Sample data* label on every product scene | "Sample data · Zarqan Demo Bank" bottom right on stills 07, 09 to 47 | Met |
| Fictional data only, Zarqan Demo Bank | All names from the demo data set; the PRO has no company name | Met |
| Real interface, never redrawn | Real captures of the built app (stills 07, 09, 10, 23 to 26, 35, 36, 45); video-only screens in the product's own shell and stylesheet for features the app does not have yet (the rest) | Partial by design: owner ruling, the build is completed to match before public release (strategy section 9, phase 1) |
| No compliance, certification or authority acceptance | Every still read: none. Rules carry "As we read it"; VAT pack says "MubinFlow does not file"; e-invoicing says "Nothing is sent to any authority from this page" | Met |
| No prices of the product, no dates promised, no vendor, no named customer | None found | Met |
| Headline figures as in the app | Net 933,730.94 (07, 22, 28, 29, 37); gross 938,680.94 (36); file 908,430.94 with 25,300.00 held (07, 23); minus 19,669.06 against September (07) | Met |
| "Sign off", never "approved" | "Sign-off recorded", "Signed off by", "Released by" (25 to 27). "Accepted" appears only for the PRO quotation (18, 20, 21), which the screens guide allows | Met |
| No AI-generated video for interface, numbers or legal text | None used; captures and Blender only | Met |
| Arabic version, labelled not natively reviewed | | Not started (after the English master) |
| 4K master, 9:16 and 1:1 versions, subtitles, clean version | | Not started (after approval of the 1080p proof) |

## Scene 01, The world of business (0:00 to 0:06)

| Strategy requirement | Still or asset | Status |
|---|---|---|
| A thin line draws across and splits into three threads | 01 | Met; the draw is Motion |
| Word cards *Hours. Leave. Salaries.*, threads drift apart, month ruler along the bottom | 02 | Met |
| One card: *Why is it this number?* | 03 | Met |
| Cut to black on the beat at 5.5 s | End of shot 03 | Motion (built at the animatic) |
| Voice: "Every month, a company pays its people. And the same question comes back." | lines a1, a2 | Met |
| Sound: low atmospheric tone | | Motion |

## Scene 02, The reveal (0:06 to 0:13)

| Strategy requirement | Still or asset | Status |
|---|---|---|
| Threads pull into one line | 04 | Met |
| The line passes through a 3D structure; cards (person, slot, case reference, payslip, ledger line) travel on it (3D-A) | 05, `blender/scene_a_structure.py` | Met in the key frame; 144 frames to render |
| Camera moves through; cards align and resolve into Home | 06, 07 | Partial: the cards align (06) and Home is a separate panel shot (07); the resolve between them is Motion |
| Wordmark with the audio signature | 08 | Met; sound Motion |
| Copy: **PEOPLE. TIME. PAY.** and **One connected experience.** | 06, 07 | Met |
| Voice: "MubinFlow. HR, payroll and finance, on one connected system." | b1, b2 | Met |

## Scene 03, People, meetings and the work that follows (0:13 to 0:24)

| Strategy requirement | Still or asset | Status |
|---|---|---|
| Push from Home into the people directory, then one record; sections resolve into order | 09, 10 | Met (real captures; the record opened is the person selected in the list, Aisha Al Marri); push Motion |
| Meeting scheduler: slot, invite, link, agenda | 11 | Met ("Invite sent", link, agenda; "Opens in your own meeting tool") |
| AI meeting assistant shows minutes; three actions lift out and land as tasks in My week | 12, 13 | Met; the lift is Motion |
| Hold on the tasks list, an owner on each line | 14 | Met |
| Copy: **One workforce. One clear picture.** and *Minutes in. Tasks out.* | 09, 10, 12 to 14 | Met |
| Sound: one soft tone as minutes lift into tasks | | Motion |

## Scene 04, The PRO round trip (0:24 to 0:37)

| Strategy requirement | Still or asset | Status |
|---|---|---|
| Residence visa shows *Expires soon*; HR presses **Send to PRO** | 15, 16 | Met |
| Reference **PRO-0001** stays on screen, small and fixed, for the whole scene | Tag top right, 16 to 21 | Met from the press onward (it does not exist before the press) |
| The PRO's link shows that case only; quotation with a promised duration | 17 | Met (AED 4,250.00, 5 working days) |
| HR accepts, Finance accepts the payment as quoted: two stamps, each with a date and a person | 18 | Met; the stamp animation is Motion |
| A payable against PRO-0001; a bank transfer matched in the reconciliation | 19 | Met |
| The PRO's second link shares the invoice; it matches; the reference ticks to *Closed* | 20, 21 | Met |
| Copy: **From an expiring visa to a paid invoice, on one reference.** | 17 to 21 | Met |
| No suggestion that MubinFlow files with any authority | No authority named on any still | Met |

## Scene 05, The payroll moment (0:37 to 0:53)

| Strategy requirement | Still or asset | Status |
|---|---|---|
| Payroll dashboard; entity and currency tags; net figure 933,730.94 rolls in | 22 | Met; the digit roll is Motion |
| Two issues: missing bank details, an incorrect IBAN | 23 | Met (real capture) |
| The IBAN is corrected on screen; an element travels to the salary-file total | 24 | Partial: the still shows an IBAN being entered and checked for the missing-details case (the real app's first fix); the travelling element is Motion |
| State moves from **Needs attention** to **Ready for sign-off** | 22 ("Needs attention"), 25 | Partial: the real app writes "Sign off · You are here" and "31 people, nobody held out", not the words "Ready for sign-off"; the film keeps the product's words |
| Sign-off, signature animation, seal; a different person releases | 26, 27 | Met for the record and the two names; the signature draw and the seal are Motion |
| Salary file prepared and checked; *Sent over the bank's channel*, sub-line *Where the bank's channel is connected*, Sample data label | 28, 29 | Met |
| Copy: **Check before payday.**, **Prepare. Sign off. Send.** | 23 to 29 | Met |
| Never "approved", "accepted" or "cleared" by a bank or authority | None | Met |
| Sound: low impact at ready for sign-off; stamp sound | | Motion |

## Scene 06, Every number has a reason (0:53 to 1:02)

| Strategy requirement | Still or asset | Status |
|---|---|---|
| A gratuity figure in large type separates into service period, basic wage and steps | 30, 31 | Met (66,000.00 = 42,000.00 + 24,000.00); the separation is Motion |
| The explanation panel with the rule and its source | 31 | Met ("As we read it") |
| A UAE-national's pension line as a worked figure with its source; a DIFC employee's DEWS line with its source | 32 (three side by side), 33 (pension), 34 (DEWS) | Met |
| Thin animated lines connect each component to its source | | Motion (not yet built) |
| Copy: **Not just the number. The working behind it.** | 30 to 34 | Met |
| Figures checked by a subject-matter reviewer before the scene is rendered | | Gap: no reviewer has signed the gratuity, pension and DEWS figures; see open point 3 |

## Scene 07, The finance desk (1:02 to 1:12)

| Strategy requirement | Still or asset | Status |
|---|---|---|
| A signed-off run posts to the ledger; *What posts next* resolves into journal lines | 35, 36 | Met (real captures) |
| A bank feed fills in and lines match | 37 | Met |
| A scanned receipt drops into expense claims with its VAT held | 38 ("Held until someone decides") | Met |
| A sales invoice is raised; e-invoicing readiness checklist; VAT return pack, nothing marked as accepted | 39, 40 | Met: 40 shows the draft invoice INV-0007 beside its readiness checks |
| One composite of three tiles: inventory, fixed assets, budget against actuals | 41 | Met |
| Copy: **Your payroll posts to your books.** | 35 to 41 | Met |
| Sound: a small tick for each bank-feed match | | Motion |

## Scene 08, One company, many views (1:12 to 1:22)

| Strategy requirement | Still or asset | Status |
|---|---|---|
| Four panels rising together: learning, engagement, 360 with nine-box, chat across entities | 42 | Met |
| A scheduled report arrives; the website and social insights panel opens beside a headcount report | 43 | Met |
| The audit trail held for three seconds: a chain, *Chain checked* | 44 (3D-C), 45 | Partial: the two shots together hold 2.7 s, not 3 |
| A role-limited view hides amounts | Capture exists (`home-hidden`), no shot | Gap; see open point 4 |
| Phone: the app icon on the home screen; the app opens on the leave balance; store listing for one second | 46, 47 | Met as the strategy's production note allows before publication: icon, then plain store names; no listing, no badges, no ratings |
| Copy: **Every action has a history.** and *iOS and Android apps · App Store · Google Play* | 44, 45, 47 | Met |

## Scene 09, Brand finale (1:22 to 1:30)

| Strategy requirement | Still or asset | Status |
|---|---|---|
| Lines, cards and interface elements converge | 48 (3D-D) | Partial: lines only; no cards or interface elements converge |
| They form the wordmark; hold on deep ink | 49 | Met |
| End card: **MubinFlow**, **People. Time. Pay. In flow.**, the descriptor, *Discover MubinFlow · Website / QR code* | 50 | Partial: no web address and no QR code, because none has been given; see open point 5 |
| Voice: "MubinFlow. Bringing your business into flow." | i1, i2 | Met |
| Sonic brand signature | | Motion |
| Brand line "MubinFlow — Everything in its place. Everything in flow." | Not on screen in the master (the strategy puts only the end-card line on the end card) | Met as written |

## Section 4 motion system, section 5 sound, section 7 production

| Requirement | Asset | Status |
|---|---|---|
| 4.1 continuous flow line | Scenes 01, 02, 09 and the six-station ribbon under every product scene | Met in stills; continuity Motion |
| 4.2 spatial interface, no floating screenshots | 3D-B panel (07) and phone (46, 47); windows with depth and camera moves elsewhere | Partial: most product shots are flat crops with a camera move, not 3D |
| 4.3 number animation (digit roll, no casino spin) | Kit `CountUp`; planned on 22, 28, 30, 36 | Motion |
| 4.4 signature animation and seal, reused small for the PRO acceptances | Planned on 26 and 18 | Motion (not yet built) |
| 4.5 calculation breakdown | 30, 31 | Met in stills; assembly Motion |
| 4.6 three interface levels | Full (07), macro crops (most), animated (flow, 3D) | Met |
| 5 music at 95 to 110 BPM locked first, beat grid, sound effects | `scripts/audio.py` exists for the tour; nothing for the master | Not started (first step after Gate 1) |
| 7A Blender 3D-A to 3D-D, 456 frames, 1080p alpha | Scripts in `blender/`; eight key frames rendered at 720p | Key frames Met; sequences Not started (after Gate 1) |
| 7B After Effects handoff package | | Not started (built from the final render's assets) |
| Flicker, loudness and one-frame-per-second sheet | | Not started (final render) |

## The 3 minute 15 second full tour (strategy section 3A)

| Requirement | Asset | Status |
|---|---|---|
| Beats T01 to T18, 184 s plus gaps, at most about 360 words | The earlier v3 cut (91 stills, 328 words, 30 fps) is in `media/launch-film-v3/stills/` and on `origin/claude/wip-film-v3` | Not started in its v2 form |
| New beats T05, T07, T14 and the added lines in T06, T08 to T10, T12, T13, T17 | The video-only screens made for the master cover them | Screens Met; script, voice and shots Not started |
| Re-timed to 24 fps on a new beat grid | | Not started |
| Three v3 statements reworded (nothing sent to a bank; pension "Not computed"; held-until-built items) | | Not started |

The tour is outside this gate. It is built after the master is approved, from the same screens and kit.

## Open points for the owner

1. **Pace.** 21 of 48 shots run under 2 s (the PRO and finance scenes most). The strategy asks for a cut every
   2 to 4 s. Recommendation: keep the count, because each cut lands on a spoken word, and judge it at the animatic.
2. **Five-word rule.** The strategy's own copy for scenes 04 and 06 is longer than five words. Recommendation:
   keep the strategy's wording.
3. **Figures.** Gratuity, pension and DEWS workings need a subject-matter reviewer's check before the final render.
4. **One missing beat.** The hide-amounts view (scene 08) has a capture but no shot: the scene is full and the
   audit beat must not shrink. Recommendation: leave it to supporting film 6.4, or give up the app-icon shot (46).
   Receipt scanning and a DEWS shot of its own were added after the independent review, which makes 50 stills, not 48.
5. **End card.** A web address or QR code is needed, or the line stays "Discover MubinFlow".
6. **Rail.** Real captures show the app's rail as it is today (no Finance item, People 29); the video-only screens
   show the final rail (Finance, People 31). It is visible only in still 07.
7. **Home screen line (still 07).** The real Home says "Net pay excludes pension for the 14 UAE nationals; to be set
   up once the fund is confirmed", while scene 06 shows pension as a worked figure. The capture is the real app and
   was not altered. It is small on screen but readable at 4K. The build must change before public release, or the
   shot is re-captured then.
8. **Phone shot (47).** It is the product's phone layout in a phone body, with the web top bar, beside the words
   "iOS and Android apps". Until the native apps exist this is the closest true picture; say if it should go.
9. **Story time.** The film's story runs over several days (sign-off 27 Oct, pay 30 Oct, invoice 3 Nov, case closed
   4 Nov). Screens were made consistent with that after the review.

## Independent review, 30 Nov 2026

A separate reviewer read the stills against the strategy. Found and fixed: one person with two job titles (now
Finance manager everywhere, as in the app); one bill number used for two bills (now B-0042 and B-0047); the salary
file shown leaving the bank before pay day (now 30 Oct); a closed renewal still showing the old expiry (now "new
expiry 7 Nov 2028"); the record opened not being the person selected; DEWS without its own shot; receipt scanning
missing; clipped text and stray highlights on about twenty stills. Found and left for the owner: points 4, 5, 7
and 8 above; the product's own sentence "so the bank would return this payment" (stills 23, 24: the real app's
words); "Finance accepted the payment as quoted" (still 18: the strategy's words for the PRO quotation).
