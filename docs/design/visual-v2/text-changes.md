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
| Phone only: clock bar (Home, Me > Attendance, Me > Time card) | the one-tap button now shows the Arabic words for its action (same words as the card) | Log arrival, Log departure, Start break, End break (unchanged) | تسجيل الوصول، تسجيل الانصراف، بدء الاستراحة، إنهاء الاستراحة | AR NEEDS NATIVE REVIEW (existing words) |
| Clock card (Home for employees, Me > Clock) | the card's action buttons use the same translated words | (unchanged) | the Arabic words above | AR NEEDS NATIVE REVIEW (existing words) |
| Phone only: clock bar removed from every other page | the button no longer appears on other people's records, lists, forms, Setup or other pages (desktop unchanged) | removed | removed | - |

## Golden
The rail group labels are visible on desktop pages the golden walk reads,
so the golden text will gain the lines "Work", "Money" and "Company"
(open rail). Phone breadcrumb removal changes the phone walk only.
The controller regenerates the goldens from this list.
