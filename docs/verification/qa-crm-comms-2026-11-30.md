# QA comms: intranet, messages, assistant, notifications, engage (30 Nov 2026)

Walked as HR, GM, manager, employee, IT (bell also for the nine other
seats) at 1440x900 and 390x844, and the main screens at 820x1180 and
1024x768. Screens: intranet (news, pages, directory, manage), messages
(list, thread, new, search, send), messaging channel (3), assistant (ask,
rules, scan, 7 questions asked), e-mail notifications (3), chat cards,
engage (surveys, builder, wall, mine, give, answer), notices, the bell
(every notification clicked for 14 seats, count against list, mark all
and undo). About 600 controls pressed by script.

## Findings

| route | role | viewport | what | status |
|---|---|---|---|---|
| bell (IT) item pages "A new error was seen" (3) | IT | all | Page crashed: RangeError Invalid time value (note date held a time) | fixed 0d6018a6 |
| bell sheet, Mark all as read | all | all | Undo toast sat behind the modal sheet, unreachable; invisible on phone | fixed 0d6018a6 (Undo inside the sheet) |
| bell sheet | all | 390 | Two-line title ran over its body line | fixed 0d6018a6 |
| header Messages button | all | ar | Label "Messages, N unread" English only | fixed 0d6018a6 (en+ar keys) |
| bell/home notes, Hide amounts on | manager, employee | all | "Annual review 2026" masked as money | fixed 0d6018a6 (+ unit test) |
| e-mail template decision-request | all | ar | Arabic said "approve" (اعتماد) | fixed 0d6018a6 (sign off) |
| #/intranet, /pages, /manage (hr, gm and all) | all | all | News and Pages empty ("No news is addressed to you") | not fixed: blocked, see below |
| #/notify-email/mailbox, #/messaging/log, e-mail delivery log, chat post log | hr, gm | all | Empty until e-mail/channel is switched on | not fixed: blocked, see below |
| bell, notices, Home notes | all | ar | Seeded notification and notice rows have no Arabic (rows fall back to English, by design for older providers; data is in packages/demo-data) | not fixed: large content job |
| e-mail preview samples | hr | ar | Sample values ("residence visa", "October 2026") English inside Arabic text | not fixed, cosmetic |
| bell | hr, gm | all | Two notifications with identical title "Arjun Menon, Payments officer" | not fixed, data wording |
| Assistant rules, Engage wall cards | all | all | Deal-kit "dead cards" no longer dead: rule cards are marked static, wall cards open the person's page | no change needed |
| e2e home-me (2 tests) | it, hr | desktop | "This page is" strict-mode match; 12 vs 13 priority tiles | not mine, fails independently of this branch's changes |

Blocked: the golden files (e2e/golden/hr and gm) contain the empty-state
lines of intranet, mailbox, delivery log and post log, and e2e/intranet
expects the first item id news-1 and an empty start. Seeding them breaks
goldens. The controller decides whether to approve a golden change.

Money and IT: HR, GM, manager, employee masked with Hide amounts on; IT
sees no money in bell, notices, messages. No "approved" in any screen
text. Bell count equals the unread rows for all 14 seats.

## Tablet 820x1180 and 1024x768

No horizontal scroll, no page errors, no banned words on 17 HR screens and
5 employee screens. Bell sheet, mark all and undo work at both sizes.

## Forms, states

Failed submits keep typed input: Give recognition (text and choice),
survey builder (title), news draft (title), receipt scanner. Empty,
error (inline alert) and success (toast or status) states exist on each;
there is no loading state because the store is local and synchronous.
Disabled buttons (Turn on, Ask for my payslip, Send me a test, Post to
chat) are intentional until consent or the switch is on.

Counts: found 13, fixed 6, not fixed 6 (blocked or content), no change 1.
Belongs elsewhere: the tab strip targets are 32px high (nav agent); the
mask rule for bare years is shared (setup agent) and was widened slightly.
