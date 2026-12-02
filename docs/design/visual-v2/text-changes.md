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
