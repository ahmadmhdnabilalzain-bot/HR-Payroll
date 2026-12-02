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

## Golden
The rail group labels are visible on desktop pages the golden walk reads,
so the golden text will gain the lines "Work", "Money" and "Company"
(open rail). Phone breadcrumb removal changes the phone walk only.
The controller regenerates the goldens from this list.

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
