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
| Record leave for someone (HR, Operations) | lede now ends "It is sent to their manager for a decision." (was "It goes to their manager like any request.") | as left | تُرسل الطلب إلى مديره للقرار. | AR NEEDS NATIVE REVIEW |
| Record leave, submit button | "Send to their manager for a decision" (was "Send to their manager") | Send to their manager for a decision | إرسال إلى مديره للقرار | AR NEEDS NATIVE REVIEW |
| Record leave, toast | "Sent to <name> for a decision" (was "Leave recorded; <name> decides.") | Sent to <name> for a decision | أُرسلت إلى <name> للقرار | AR NEEDS NATIVE REVIEW |
| Record leave, row status | "Waiting for <name>" (was "Waiting") | Waiting for <name> | بانتظار <name> | AR NEEDS NATIVE REVIEW |
| Record leave, no working days | the reason is added: "Public holiday: <names>." and "Rest days (Saturday and Sunday): <n>." | Public holiday: <names>. / Rest days (Saturday and Sunday): <n>. | عطلة رسمية: <names>. / أيام راحة (السبت والأحد): <n>. | AR NEEDS NATIVE REVIEW; holiday names are English data |
| Resignations list, row (waiting) | new line under the status: when the final settlement exists, from the chain's last step | The final settlement is worked out once HR accepts the resignation. | تُحسب التسوية النهائية بعد أن يقبل الموارد البشرية الاستقالة. | AR NEEDS NATIVE REVIEW |
| Resignation record (waiting) | "next" line adds the same sentence after the step line | (same sentence) | (same sentence) | AR NEEDS NATIVE REVIEW |
| Resignation record, Settlement tab (waiting; pay seats only) | new tab showing the engine's working as an estimate; final only once accepted | Estimate, not final | تقدير، وليس نهائيًا | AR NEEDS NATIVE REVIEW |
| Endings (HR records, waiting) | new line under "Waiting for ..." with the rule for an ending HR records | The final settlement is worked out once the General manager signs off the resignation. | تُحسب التسوية النهائية بعد أن يوقّع المدير العام على الاستقالة. | AR NEEDS NATIVE REVIEW |
| People, header (HR, GM; every tab) | new action "Record a leaver": links to the existing Resignations flow (no new flow) | Record a leaver | تسجيل موظف مغادر | AR NEEDS NATIVE REVIEW |
| Person record, More actions (HR, GM; person still employed) | new item "End employment": opens the existing flow with that person chosen | End employment | إنهاء الخدمة | AR NEEDS NATIVE REVIEW |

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

## Leave decline reason (walk fix 1)
Shown only after a manager or HR presses Decline on a leave request (the
sheet), or on a request declined with a reason. No default-page line moves.

| Screen | Change | EN | AR | Status |
| --- | --- | --- | --- | --- |
| Time off, Home (manager), My leave, person's Requests tab: Decline sheet | title | Decline {name}'s request | رفض طلب {name} | AR NEEDS NATIVE REVIEW |
| same sheet | field label | Reason | السبب | AR NEEDS NATIVE REVIEW |
| same sheet | hint | 3 to 200 characters. {name} will see this reason. | من 3 إلى 200 حرف. سيرى {name} هذا السبب. | AR NEEDS NATIVE REVIEW |
| same sheet | error, too short | Use at least 3 characters. | اكتب 3 أحرف على الأقل. | AR NEEDS NATIVE REVIEW |
| same sheet | error, too long | Use 200 characters or fewer. | اكتب 200 حرف أو أقل. | AR NEEDS NATIVE REVIEW |
| same sheet | submit button | Decline request | رفض الطلب | AR NEEDS NATIVE REVIEW |
| same sheet | cancel button | Cancel | إلغاء | AR NEEDS NATIVE REVIEW |
| declined leave rows (Time off, Home, My leave, Requests tab) | reason line | Reason: {reason} | السبب: {reason} | AR NEEDS NATIVE REVIEW |
| bell note to the employee | reason appended | Reason: {reason} | السبب: {reason} (note text is hard-coded in timeoff/notes.ts, as the rest of that note is) | AR NEEDS NATIVE REVIEW |

## Walkfix 18: a reason on the cross-training plan decline
Only the decline sheet of a cross-training plan (intel, bus-factor list) is
new. Its Decline button, the sheet's reason field and submit label use the
shared decline words. The time-correction and encashment declines reuse the
shared sheet and existing words (no new line).

| Screen | Change | EN | AR | Status |
| --- | --- | --- | --- | --- |
| Bus-factor list, Decline sheet | title (new) | Decline this cross-training plan | رفض خطة التدريب المتبادل هذه | AR NEEDS NATIVE REVIEW |

## Walkfix 18: a letter with an amount is not made while amounts are hidden
Shown only on a tap of Download PDF, Print or the Print menu item for a letter
that states an amount, while Hide amounts is on (or the IT seat). Nothing is
made. No default-page line moves.

| Screen | Change | EN | AR | Status |
| --- | --- | --- | --- | --- |
| Any letter PDF with an amount (salary certificate and other letters), download and print | refusal message (new) | Show amounts first, then download or print this letter. | أظهر المبالغ أولًا، ثم نزّل هذا الخطاب أو اطبعه. | AR NEEDS NATIVE REVIEW |

## Walkfix 18: Request a hire starts with no start date
The start date is empty until the manager picks one, and is required (the
same missing-field line as role, grade and reason). Headcount 1 and the
hiring manager's own name stay as sensible defaults. The cost figure waits
for a start day. A budgeted position still brings its own planned start.
Default-page text: none (the form is not on the golden walk).

| Screen | Change | EN | AR | Status |
| --- | --- | --- | --- | --- |
| Request a hire, Target start date | empty field says "Choose a date" (was a broken date) | Choose a date | اختر تاريخًا | AR NEEDS NATIVE REVIEW |
| Request a hire, Send | missing start date line | Choose a start date before sending. | اختر تاريخ البدء قبل الإرسال. | AR NEEDS NATIVE REVIEW |
| Request a hire, cost summary | waits for a start date | Choose a start date to see the cost | اختر تاريخ البدء لرؤية التكلفة | AR NEEDS NATIVE REVIEW |
| Request a hire, confirmation | start row (reuses "Target start date") | Target start date | تاريخ البدء المستهدف | existing words |

## Walkfix 18: an unissued letter says "Download draft" to everyone
Only the label of the download button on a request record that holds an
unissued letter changes; it is shown to HR and the General manager, as before.
The file is still marked as a draft. Print keeps its label; the draft mark is
on the printed file too. No default-page line moves (no golden line).

| Screen | Change | EN | AR | Status |
| --- | --- | --- | --- | --- |
| Request record (asks), unissued letter, Download | label (new key) | Download draft | تنزيل مسودة | AR NEEDS NATIVE REVIEW |
