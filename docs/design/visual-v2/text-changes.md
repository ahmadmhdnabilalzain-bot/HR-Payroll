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
| Home (HR) | "Documents expiring" card: figure 18, unit "expired, or due in 60 days", facts "Expired 4 · Next 30 days 8 · 31 to 60 days 6" (was "in the next 60 days", "Expired 4 · 30 days: 8 · 60 days: 6 · 90 days: 6") | English as stated | (board words are English-only, as today) | AR not shown (board words English-only) |
| Home (HR) | KPI "Expired or due in 30 days", value 12, sub "4 expired, 8 in the next 30 days" (was "Documents expiring, 30 days", 9, "{n} within 60 days") | as stated | منتهية أو تنتهي خلال 30 يومًا; "{expired} منتهية، و{next} خلال 30 يومًا" | AR NEEDS NATIVE REVIEW |
| Documents expiring | band words: "Next 30 days", "31 to 60 days", "61 to 90 days" (were "30 days", "60 days", "90 days"; pill "Within 30/60/90 days") | as stated | خلال 30 يومًا; من 31 إلى 60 يومًا; من 61 إلى 90 يومًا | AR NEEDS NATIVE REVIEW |
| Documents expiring | band totals: "Expired and next 30 days", "Expired, next 30 days and 31 to 60 days", lede "Showing: {band}." | as stated | منتهية وخلال 30 يومًا; منتهية، وخلال 30 يومًا، ومن 31 إلى 60 يومًا; عرض: {band}. | AR NEEDS NATIVE REVIEW |
| Home (HR) | "All N priorities" opens a page "Priorities": "Waiting for a decision" (N) then "All priorities" (N), each row type, concern, urgency, link | as stated | الأولويات; كل الأولويات; مهمة توقيع; يحتاج إجراء; للمتابعة; سليم; لا شيء يحتاج نظرة اليوم. | AR NEEDS NATIVE REVIEW |
| Profile, Timeline (History) | the history is a dated timeline; words unchanged | - | - | - |
| Documents expiring (every row) | each row's buttons name the person: accessible name "{what} for {name}" (visible words unchanged; company rows name the paper) | {what} for {name} | {what} لـ{name} | AR NEEDS NATIVE REVIEW |
| Documents expiring (desktop) | row actions in one column at the row's end (same order on every row); the tab strip wraps instead of cutting a label | (existing) | (existing) | - |

## Golden
The rail group labels are visible on desktop pages the golden walk reads,
so the golden text will gain the lines "Work", "Money" and "Company"
(open rail). Phone breadcrumb removal changes the phone walk only.
The controller regenerates the goldens from this list.
