# Owner cheat sheet: Friday 27 Nov 2026, 15:00 Dubai

**Link:** https://hr-payroll-demo-site-223y.onrender.com
Backup: mubinflow-demo.html on the laptop desktop (double click, no internet).

## Open first
- Laptop (big screen): a fresh window (a new tab starts a clean story;
  in an old one use the person menu, "Reset the demo story"), reload
  once, check top left says
  "MubinFlow demo: fictional data". The opening film plays once, on a
  laptop only; Skip is always visible. Replay: Cmd K, "Replay opening".
- Your iPhone: open the link in Safari. Sign in as Fatima Al Ketbi (HR
  manager), check Home loads, tap the round initials (the person menu:
  "Demo: switch person" is there), tap search at the top. Do this before they arrive.

## How the three open it
HR Manager, General Manager, IT Manager: each opens the link in Safari on
their own iPhone. Each phone has its own copy: nothing they tap reaches
your screen, and each tab keeps its own entries (a reload keeps them,
"Reset the demo story" in the person menu starts again). No film on
phones.
Tell them once: "Tap anything. Round initials, top right, change who you
are." Suggest HR Manager as Employee, GM as General manager, IT Manager as
IT manager.

## Real versus demo
- All data is fictional (Zarqan Demo Bank, every person, salary, IBAN).
- Entries are kept in the browser tab only (a reload keeps them; a new
  tab or "Reset the demo story" starts clean). No server behind it.
- Built and tested in the real system: pay run, bank check, salary file,
  gratuity, leave, roles, audit. Some panel screens are demo scenes only.
- Numbers: net 933,730.94 (31 people); gross 938,680.94; file 908,430.94
  with 25,300.00 held, then 933,730.94; Oct vs Sep net −19,669.06;
  leaver settlement 191,702.27 "so far" (notice pay not yet added).

## Do NOT claim
- No compliance, certification or regulator acceptance. Say "as we read
  the law" and "we will confirm". No SOC 2, no ISO 27001, no pen test.
- Pension for UAE nationals: "Not computed", on purpose. No rate, no fund.
- Arabic: hidden until a native speaker reviews it. No date.
- Do not call the data real. Do not name any vendor: "your current system".
- No price, support hours or dates you have not decided.

## Five honest answers
1. **Where is it hosted? UAE data residency?** The demo is hosted in
   Frankfurt, on invented data only. The region for a live account is not
   decided; UAE is the goal. We agree it with you and counsel, in writing,
   before any real data.
2. **Security model?** Each action needs a permission; the preparer cannot
   sign off; sensitive fields encrypted per company; audit trail that
   cannot be edited without detection. Designed and tested by us; no
   outside test or certification yet.
3. **Integrations?** REST API, read-only keys, webhooks, the standard SIF
   salary file, CSV. Single sign-on is written but not set up for a client.
   Accounting connectors are planned, not built.
4. **Price?** Not decided. "I will send it in writing next week."
5. **Moving from your current system?** Through a parallel run: both
   systems for one or two months, compare the numbers. The migration tool
   is not built yet; we start from their exports.

## Prepared answers on the law
- **Gratuity:** needs ONE year of service. "Two years" is the cap (two
  years' wage), not the minimum.
- **Annual leave:** 30 days (the law does not say calendar or working;
  our sample policy counts working days).
- **Referrals:** the 8% is the AGENCY fee. The staff referral bonus is a
  flat amount by grade. Both payable after the hire's first 90 days (our
  demo terms).
- **Loan deduction vs WPS (UNVERIFIED, Resolution 340/2026 from secondary
  sources only):** "The law caps deductions at half the wage; WPS may
  still flag a person paid below 85% of the wage; we would confirm with
  MOHRE and the WPS agent."

## If it goes wrong (60 seconds)
Slow link: offline file. Odd screen: reload; still odd: person menu,
"Reset the demo story" (story restarts), or if the menu is out of reach
open the address with `?reset=1` on the end. Wrong
person: initials, top right. Amounts a problem: "Hide amounts" in the top
bar. Film hangs: Skip.
