# QA-CRM setup, access, audit, security (30 Nov 2026)

Method: the existing hide-amounts leak scan (`e2e/leak-scan.spec.ts`, 1440 x 900)
run for HR, GM, manager, employee and IT over every route in `e2e/leak-routes.d`
(Hide amounts on; text, aria, titles, SVG, palette, explain panels); a route
walker (59 setup, audit, security, IT, billing routes, HR/GM/IT desktop, HR
phone 390: errors, blank, horizontal scroll, banned words); a dead-click walk
(HR desktop, first 15 setup routes plus access, connections, data, migration,
structure grades, whatsapp; IT on the ERP pages).

| route | role | viewport | what | status |
|---|---|---|---|---|
| #/airticket/setup | HR, GM | desktop | Ticket allowance input showed "3000.00" with Hide amounts on | fixed 843085dd |
| scan rules | all | desktop | Scanner read hours ("329.67 of 160 h"), minute windows, basis points, "5000 rows", "1,000,000 characters" as money (billing, dayrules, reports/feed, insights/import) | fixed 843085dd (money-scan test) |
| #/it/report | HR, IT | phone | Page scrolled sideways (wide tables) | fixed (see git log, asks.module.css) |
| #/setup/erp/teams | HR, IT | desktop | "Open in MubinFlow" / "Decide later" preview chips looked like buttons | fixed, now dashed |
| #/reports/it-dashboard and IT Home | IT, HR | desktop | "Check the chain" works on both (status and toast change); deal-kit note is stale | not reproduced |
| #/setup/erp/gl | HR, IT | desktop | No dead cards found (no clickable-looking cards; all controls act). Header says "All mapped" while every row says "Not mapped" (no journal yet) | not fixed: text is pinned by golden files |
| #/crm/templates | HR, GM | desktop | Price bands ("Under AED 10,000") show with Hide amounts on | belongs to crm |
| #/reports/feed, #/insights/import | HR, GM | desktop | Only limits (rows, characters); no money | not a leak |

Counts: found 8, fixed 4, not reproduced 1, not fixed 1 (golden-pinned),
belongs elsewhere 1 (crm templates), not a leak 1.
Leak scan after fixes: employee, IT, manager show none; HR/GM left only
crm/templates. No page errors, console errors or blank pages on the 59 routes.
Not walked: full dead-click pass beyond the routes above (slow on a shared
machine); phone leak scan; finance and other seats.
