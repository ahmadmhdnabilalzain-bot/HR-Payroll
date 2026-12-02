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
