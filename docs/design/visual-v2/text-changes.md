# Visual v2: text changes

Every visible line that is new, moved or removed by the restyle, in
English and Arabic. e2e/golden/*.txt was NOT edited (the controller
regenerates it); the golden diff is listed under "Golden".

| Screen | Change | EN | AR | Status |
| --- | --- | --- | --- | --- |
| Rail (every page, open rail) | new group label "Work" | Work | العمل | AR NEEDS NATIVE REVIEW |
| Rail (every page, open rail) | new group label "Money" | Money | المال | AR NEEDS NATIVE REVIEW |
| Rail (every page, open rail) | new group label "Company" | Company | الشركة | AR NEEDS NATIVE REVIEW |
| Rail foot | company name and monogram (existing company name, data.companyName) | (existing) | (existing) | - |
| Home (phone) | breadcrumb "Home /" hidden on phone (desktop unchanged) | removed on phone only | removed on phone only | - |
| Home (phone) | quick-action tiles under the hero for HR: Fix, Decisions, People, Pay run, Reports, Inbox (existing labels, moved) | existing | existing | - |
| Home | "Pay day mode" line moved into the Fix card header (wording unchanged) | moved | moved | - |
| Home | status pills Fix, Open, Decide now coloured (wording unchanged) | - | - | - |
| Profile (every tab) | new left card title "Contact" (the work email and Emirates ID card) | Contact | جهة الاتصال | AR NEEDS NATIVE REVIEW |
| Profile (every tab) | left cards "Job and grade" and "Documents and expiries" reuse the tab labels (existing words) | (existing) | (existing) | - |
| Profile, Job tab | Employment no longer repeats Joined, Grade, Work email, Emirates ID (now in the left cards; same words) | removed here, shown on the left | removed here, shown on the left | - |
| Profile, Timeline (History) | the history is a dated timeline; words unchanged | - | - | - |
| Request a hire (form) | Role, Grade and Reason open with a placeholder instead of a pre-filled choice | Choose a role / Choose a grade / Choose a reason | اختر الدور الوظيفي / اختر الدرجة / اختر السبب | AR NEEDS NATIVE REVIEW |
| Request a hire (form) | cost summary says what is needed until Role and Grade are chosen | Choose a role and a grade to see the cost | اختر الدور الوظيفي والدرجة لرؤية التكلفة | AR NEEDS NATIVE REVIEW |
| Request a hire (form) | a missing required field is said beside it after sending is tried | Choose a role before sending. (and grade, reason) | اختر ... قبل الإرسال. | AR NEEDS NATIVE REVIEW |
| Request a hire (form) | confirmation before sending | Send this request? / Check the details. The request goes on once it is sent. / Send request / Back | إرسال هذا الطلب؟ / راجع التفاصيل. يمضي الطلب بعد إرساله. / إرسال الطلب / رجوع | AR NEEDS NATIVE REVIEW |
| Phone only: clock bar (Home, Me > Attendance, Me > Time card) | the one-tap button now shows the Arabic words for its action (same words as the card) | Log arrival, Log departure, Start break, End break (unchanged) | تسجيل الوصول، تسجيل الانصراف، بدء الاستراحة، إنهاء الاستراحة | AR NEEDS NATIVE REVIEW (existing words) |
| Clock card (Home for employees, Me > Clock) | the card's action buttons use the same translated words | (unchanged) | the Arabic words above | AR NEEDS NATIVE REVIEW (existing words) |
| Phone only: clock bar removed from every other page | the button no longer appears on other people's records, lists, forms, Setup or other pages (desktop unchanged) | removed | removed | - |
| Log attendance, first-use sheet (employee) | the counsel drafting note ("Provisional wording..." and "Questions for counsel...") is removed from the employee's sheet and moved to the Setup attendance page for HR and IT (same words, see next row) | removed | removed | - |
| Log attendance, first-use sheet | new lead sentence: "Logging arrival records the time." | Logging arrival records the time. | تسجيل الحضور يسجل الوقت. | AR NEEDS NATIVE REVIEW |
| Log attendance, first-use sheet (location on) | lead says the location is read once | Logging arrival records the time, and your location is read once. | تسجيل الحضور يسجل الوقت، ويُقرأ موقعك مرة واحدة. | AR NEEDS NATIVE REVIEW |
| Log attendance, first-use sheet | new photo choice legend "Photo" | Photo | الصورة | AR NEEDS NATIVE REVIEW |
| Log attendance, first-use sheet | "Agree and continue" replaced by "Continue with the photo" (photo modes only; "Agree and continue" stays when the photo is off) | Continue with the photo | المتابعة مع الصورة | AR NEEDS NATIVE REVIEW |
| Log attendance, first-use sheet | one line under "Continue with the photo" | A photo is taken when you log arrival and departure. | تُلتقط صورة عند تسجيل الحضور والانصراف. | AR NEEDS NATIVE REVIEW |
| Log attendance, first-use sheet (location on) | line under "Continue with the photo", with location | A photo is taken when you log arrival and departure, and your location is read once. | تُلتقط صورة عند تسجيل الحضور والانصراف، ويُقرأ موقعك مرة واحدة. | AR NEEDS NATIVE REVIEW |
| Log attendance, first-use sheet | one line under "Continue without the photo" | No photo is taken. HR is told why there is no photo. | لا تُلتقط صورة. تُبلَّغ الموارد البشرية بسبب عدم وجودها. | AR NEEDS NATIVE REVIEW |
| Log attendance, first-use sheet (location on) | line under "Continue without the photo", with location | No photo is taken and your location is not read. HR is told why there is no photo. | لا تُلتقط صورة ولا يُقرأ موقعك. تُبلَّغ الموارد البشرية بسبب عدم وجود صورة. | AR NEEDS NATIVE REVIEW |
| Log attendance, first-use sheet | disclosure button "How this is used" (opens the full existing text, unchanged, which is now behind it) | How this is used | كيف تُستخدم هذه المعلومات | AR NEEDS NATIVE REVIEW |
| Log attendance, first-use sheet | the nine existing disclosure lines (clockNotice in packages/demo-data) move behind "How this is used"; words unchanged, English only as before | moved | moved | Arabic not provided (existing gap) |
| Setup, Attendance devices (HR and IT only) | new card title "Attendance notice wording" | Attendance notice wording | صياغة إشعار الحضور | AR NEEDS NATIVE REVIEW |
| Setup, Attendance devices (HR and IT only) | the counsel drafting note, moved here, same words: "Provisional wording. Not reviewed by counsel. Questions for counsel: ..." | moved (existing words) | moved (existing words) | - |
| Log attendance, Demo controls | summary label "Demo controls" becomes "Demo controls (demo only)" | Demo controls (demo only) | عناصر التحكم التجريبية (للعرض فقط) | AR NEEDS NATIVE REVIEW |
| Log attendance, Demo controls | new line in the demo box | For the demo only. They set the demo clock and the connection. | للعرض فقط. تضبط الساعة التجريبية والاتصال. | AR NEEDS NATIVE REVIEW |

## Golden
The rail group labels are visible on desktop pages the golden walk reads,
so the golden text will gain the lines "Work", "Money" and "Company"
(open rail). Phone breadcrumb removal changes the phone walk only.
The controller regenerates the goldens from this list.

## Walkfix 4: the team manager's Home and the reviews page

Visible lines that change for the team manager (Arjun Menon, demo day
27 October). Arabic marked NEEDS NATIVE REVIEW where new. The reviews
page is English-only by its own word file; its Arabic lines are in
home/board/words-ar.ts (REVIEWS_AR).

| Screen | Change | EN old → new | AR old → new | Status |
| --- | --- | --- | --- | --- |
| Home (team manager) | headline counts every decision, or names the one | "One leave request waits for you." → "7 things wait for your decision." | "طلب إجازة واحد بانتظارك." → "7 أمور بانتظار قرارك." | AR NEEDS NATIVE REVIEW |
| Home (team manager) | headline, nothing waiting | "No leave requests wait for you." → "Nothing waits for your decision." | "لا طلبات إجازة بانتظارك." → "لا شيء بانتظار قرارك." | AR NEEDS NATIVE REVIEW |
| Home (team manager) | "My team's requests": status | "Watch" → "Needs action" | (existing words) | - |
| Home (team manager) | "Reviews due": count and unit | "4 to finish" → "2 to rate now" | "to finish" → "للتقييم الآن" | AR NEEDS NATIVE REVIEW |
| Home (team manager) | "Reviews due": status | "Watch" → "Needs action" | (existing words) | - |
| Home (team manager) | "Reviews due": fact | "2 ready to rate now" → "2 waiting on the employee's self review" | "{n} ready to rate now" (English) → "{n} بانتظار التقييم الذاتي من الموظف" | AR NEEDS NATIVE REVIEW |
| Home (team manager) | NEW card "Overtime to decide" (Needs action, count 2) | (new) "Overtime to decide"; unit "to decide"; worst "{name}: {n} to decide"; fact "Claims {claims} · Crew requests {crew}"; empty "No overtime waits for you"; link "Open overtime" | "العمل الإضافي للقرار"; "للقرار"; "{name}: {n} بانتظار قرارك"; "المطالبات {claims} · طلبات الفريق {crew}"; "لا يوجد عمل إضافي بانتظارك"; "فتح العمل الإضافي" | AR NEEDS NATIVE REVIEW |
| Home (team manager) | NEW card "Purchases to sign off" (Needs action, count 2) | (new) "Purchases to sign off"; unit "to sign off"; worst "{number}: {title}" or "Order {number}"; fact "Requisitions {reqs} · Orders and bills {orders}"; empty "Nothing in purchasing waits for you"; link "Open purchasing" | "مشتريات للتوقيع"; "للتوقيع"; "{number}: {title}" or "أمر شراء {number}"; "الطلبات {reqs} · أوامر الشراء والفواتير {orders}"; "لا شيء في المشتريات بانتظارك"; "فتح المشتريات" | AR NEEDS NATIVE REVIEW |
| Home (team manager) | NEW card "Check-ins" (Watch, count 3; not a decision) | (new) "Check-ins"; unit "key results to check in"; worst "{title}: at risk or due a check-in" or "Every key result is on track"; link "Open check-ins" | "تحديثات التقدم"; "نتائج رئيسية تحتاج تحديثًا"; "{title}: معرضة للخطر أو تستحق تحديثًا" or "كل نتائجك الرئيسية على المسار"; "فتح تحديثات التقدم" | AR NEEDS NATIVE REVIEW |
| Team reviews page (me/team-reviews) | lede count | "Reviews to do: 2." → "2 to rate now." | (page English-only) "{n} للتقييم الآن" | AR NEEDS NATIVE REVIEW |
| Team reviews page | status of a review the employee has not sent | "Not started" / "Self review in progress" → "Waiting on the employee" | (page English-only) "بانتظار الموظف" | AR NEEDS NATIVE REVIEW |
| Rail (team manager) | Operations badge 7 → 2; Requests 1 → 1; Pay 2 → 2; Me 6 → 2 | badge numbers only | (numbers) | - |

## Walkfix 4: rail badges for the other seats
Only the badge numbers move (no wording): HR Operations 7 → 6; General
manager Operations 14 → 4; employee Operations 3 → 0 and Me 5 → 0. Home
headline and HR's "Waiting for a decision" (4) are unchanged.

## Walk fix 15: navigation (rail, phone bar, Me, More sheet, pay run)

Visible text that changes, per seat. The rail and the phone bar appear on
every page, so each change is said once per seat here. Labels for the
other seats (HR, GM, IT, manager, finance) do not change.

| Screen | Change | EN | AR | Status |
| --- | --- | --- | --- | --- |
| Rail and phone bar, employee | "Operations" becomes "Time off" (it opens #/time-off, titled Time off) | Time off | الإجازات (existing page title) | - |
| Rail and phone bar, employee | "Pay" becomes "My payslips" (it opens the employee's payslips, titled My payslips) | My payslips | قسائم راتبي (existing page title) | - |
| Me landing page (#/me), employee, manager, finance | new page: heading "Me" (existing word) | Me | أنا (existing word) | - |
| Me landing page | new group headings | My pay / My time / My requests / My record / My team | رواتبي / وقتي / طلباتي / سجلي / فريقي | AR NEEDS NATIVE REVIEW |
| Me landing page | links are existing page names; a count beside a link says "N waiting" (existing words) | (existing) | (existing) | - |
| Phone More sheet, every seat with personal pages | opens on the personal groups above, with a line "Your pages" and an "All pages" button before the full list and its filter | Your pages / All pages | صفحاتك / كل الصفحات | AR NEEDS NATIVE REVIEW (All pages is existing) |
| Pay run page (review, fix, approve, pay), HR and General manager | one link under the step bar: "Checks before pay" (existing page title) | Checks before pay | فحوصات قبل الدفع (existing) | - |
| Rail badges, every seat | the badge's accessible name says what it counts (not visible): "N decisions waiting", "N leave requests waiting", "N waiting in <section>" | as stated | as stated | AR NEEDS NATIVE REVIEW |
| Rail, every seat | the "All pages in <section>" button is always shown (it was hover only); no visible words | (no new words) | (no new words) | - |
