# Daily-work map: how much of a company week the app holds

Date 2026-11-29. Branch worktree-agent-a13c946353b87540a, from LEDGER 24f.
Analysis only; no product code changed. Author: Claude. Every frequency,
headcount and tool-today cell is an ESTIMATE (marked as such below) unless a
source is named. Status cells come from the registry and the ledger, not from a
new walk in a browser.

## 1. The answer in six lines

- The map has 349 jobs: 319 applicable to every client (A), 18 applicable only
  to an insurer (I), 7 outside the denominator (X) and 5 parked for SME field
  work (P).
- Frequency-weighted, 81.6% of the demo bank's weekly work has an area (strict
  credit; 88.0% if a partly covered job counts in full). For a 250-person
  company it is 86.2% (93.3%).
- Verified is 0.0% and backed is 0.0% in every segment. LEDGER 24c: nothing
  built this session is past demo scene. packages/api holds migrations for
  people, leave, payroll, SIF, documents, letters, approvals, expenses and
  channels; apps/web/src/api has an HTTP client beside the mock one, but I did
  not check what main.tsx uses or whether any screen was walked on it:
  UNVERIFIED, and none counts.
- The score is flattering because one job dominates: chat messages (45.6% of the
  250-person weight). With chat halved the 250-person score is 82.1%; without
  it, 74.6%. Frequency counts events, not minutes: treat the ranking as a first
  cut.
- The biggest gaps are not features. They are seats (finance, PRO and
  administration, compliance and the chairman cannot open the areas that exist),
  spend and payables, meetings, and the partly covered clock-in.
- Build order: first back and verify the heaviest covered jobs (LEDGER 24c),
  then seats, then spend, then meetings and notes. Section 9.

## 2. Denominator and applicability

Denominator (Claude's ruling, the owner may overrule): the internal work of
running the company: people, time, pay, spend, assets, documents, requests,
internal messages and management reporting. Outside it: the company's own line
of business (a bank's cash and credit, an insurer's quotes, underwriting and
claims decisions), its facilities, and steps others control (payment release in
the bank portal, filing in a government portal, mail to outsiders).

A job is in the ranking only if all five hold (LEDGER 24l): UAE; inside the
denominator; useful to a bank or an insurer; not another party's licensed
activity; consistent with the privacy decisions (no monitoring of personal
accounts, no communication profiling, no wearables, no screenshots or
keystrokes). No row asks for any of those. Scope codes in the tables:

- A: applicable to bank and insurer alike; weighted.
- I: applicable to an insurer only; weighted in the insurer score only.
- X: outside the denominator (facilities, cash handling); listed so nothing is
  lost, not weighted, not ranked.
- P: parked for later SME clients (field and blue-collar work); not weighted,
  not ranked, not deleted.

## 3. How to read the tables

One table per role, one row per job. The 80-column rule leaves no room for
headcount in every row, so headcounts sit in the role table in section 4 and the
weight of a row is f x headcount of its role.

Columns: ID; Job; f/wk (ESTIMATE: times per week per person in the role,
averaged over people holding it); Today (where it is done now in a typical UAE
company, an estimate); Area (area id from apps/web/src/nav/areas; ~home, ~item
and ~status are shell screens with no area id; a trailing ! means the area
exists but this role cannot open it; - means none); St; Exit; Sc.

|Code|Today: where the job is done now (estimate)|
|---|---|
|E|email|
|W|WhatsApp or SMS|
|X|Excel or Sheets|
|P|paper|
|D|shared drive|
|G|government portal|
|A|accounting software|
|B|bank portal|
|M|meeting, phone or word of mouth|
|H|HR or payroll software already in use|
|I|insurer or broker portal|

|Code|St: status|Credit|
|---|---|--:|
|N|none: no area, or the role cannot open it|0|
|d|demo scene, covers part of the job|0.5|
|D|demo scene, covers the whole job|1|
|B|backed (schema, route, migration, RLS, audit, tests)|1|
|V|verified in a browser by the real person on the exact commit|1|

Today the B and V columns are empty. Every D and d row leaves the app for the
same underlying reason: it runs on in-memory demo state. The Exit code names the
other reasons.

|Code|Exit: why someone leaves the app|
|---|---|
|F|missing feature|
|R|the role cannot open it (no seat, or the area is closed to it)|
|I|missing integration (bank, ledger, mail, calendar, device)|
|M|no mobile or field use, no push|
|C|no document capture (scan, photo, reading)|
|S|a step an outside party controls (portal, bank, regulator)|
|L|a rule or law not yet sourced, or counsel review pending|
|B|bulk import or migration missing|
|-|none beyond demo state|

Role seats. The registry has five roles: hr, gm, it, manager, employee
(demo/state.tsx). I map the ten requested roles as: employee to employee; line
manager and branch manager to manager; HR manager and HR officer to hr (one
role, so no maker and checker inside HR); GM to gm; IT manager to it. Finance
officer, office administrator or PRO, compliance officer and insurer staff have
NO seat: they sign in as employee. The chairman is the GM view, read only, shown
as one board (shell/CompanyStatus.tsx, sign-in.ts): about ten tiles, no areas. A
job counts as covered only if the role can open the area; every D and d row was
checked against role lists that I copied by hand from the registry source
(including noIt); I did not run the registry.

## 4. Headcount in role (hats, not seats)

A hat count: the employee role counts everyone (so employee jobs are done by all
31); other roles carry only their extra jobs, so nothing is counted twice. Demo
figures are read from the roster in packages/demo-data/src/roster-data.ts (31
staff, three sites). The 250-person figures are ESTIMATES of a typical bank or
insurer branch network.

|Role|Demo 31|250|Demo basis|
|---|--:|--:|---|
|Employee|31|250|all staff|
|Line manager|8|30|3 heads of unit, 2 branch, 3 finance/HR/IT|
|HR manager|1|1|Fatima Al Ketbi|
|HR officer|1|3|Grace Wanjiru|
|General manager|1|1|Khalid Al Nuaimi|
|Finance, accountant|2|6|finance manager, accountant|
|IT manager|1|2|Vikram Rao|
|Branch manager|2|6|Khalidiya, Al Ain|
|Office admin, PRO|1|3|executive assistant; no PRO on roster|
|Chairman, owner|1|1|fictional, not on payroll|
|Compliance, licences|1|2|compliance officer|
|Agency, commission|0|4|insurer only|
|Claims, underwriting|0|60|insurer only|

Insurer roles (REG applies to a bank too; AGT and CLU are insurer only) are the
coordinator's addition of 29 Nov. Claims handling and underwriting decisions are
the insurer's line of business and are not in the map; CLU holds only the
internal jobs of licensed staff.

## 5. The jobs, one table per role

### 5.1 Employee (demo 31, 250: 250)

|ID|Job|f/wk|Today|Area|St|Exit|Sc|
|---|---|--:|---|---|:-:|---|---|
|EMP01|Read own payslip|0.25|EH|me.payslips|D|-|A|
|EMP02|Ask HR about a payslip line|0.08|WM|me.payslips|D|-|A|
|EMP03|Get salary certificate|0.04|EP|me.ask|D|-|A|
|EMP04|Request bank, embassy or visa letter|0.03|EP|me.ask|D|-|A|
|EMP05|Request annual leave|0.3|EWH|me.leave|D|-|A|
|EMP06|Check leave balance|0.4|HM|me.leave|D|-|A|
|EMP07|Request sick leave with certificate|0.06|WE|me.leave|d|C|A|
|EMP08|Request maternity, hajj or other leave|0.02|EP|me.leave|D|-|A|
|EMP09|Change or cancel booked leave|0.05|EW|me.leave|D|-|A|
|EMP10|Clock in and out for the day|5|HM|time.my-card|d|IM|A|
|EMP11|Ask for attendance correction|0.15|WE|me.ask|d|F|A|
|EMP12|Request a work-from-home day|0.2|EW|me.ask|d|F|A|
|EMP13|Check own shift or roster|1.5|WP|ops.my-schedule|D|-|A|
|EMP14|Swap a shift with a colleague|0.1|W|ops.my-schedule|d|F|A|
|EMP15|Submit overtime worked for approval|0.3|EX|time.overtime!|N|R|A|
|EMP16|Check own tasks and deadlines|3|WM|ops.my-tasks|D|-|A|
|EMP17|Update task status|2|WM|ops.my-tasks|D|-|A|
|EMP18|Read company announcements|2|EW|ops.announcements|D|M|A|
|EMP19|Message a colleague|15|W|ops.messages|D|M|A|
|EMP20|Post in a team channel|4|W|ops.messages|D|M|A|
|EMP21|Submit expense claim with receipt|0.15|EXP|me.expenses|d|C|A|
|EMP22|Track claim status|0.15|EW|me.expenses|D|-|A|
|EMP23|Claim mileage or per diem|0.03|X|me.expenses|d|F|A|
|EMP24|Request laptop or equipment|0.05|EW|me.ask|D|-|A|
|EMP25|Request system access or role|0.04|E|requests.access|D|-|A|
|EMP26|Report an IT fault|0.1|WM|-|N|F|A|
|EMP27|Change own details, IBAN, phone|0.05|EP|me.change-details|D|-|A|
|EMP28|Upload visa, ID or passport copy|0.03|WE|me.documents|d|C|A|
|EMP29|Check own document expiry|0.1|M|me.papers-expiring|D|-|A|
|EMP30|Sign contract or acknowledgement|0.1|EP|me.sign|D|L|A|
|EMP31|Read and acknowledge a policy|0.1|EP|me.policies|D|-|A|
|EMP32|Ask a policy question|0.05|EM|me.policies|D|-|A|
|EMP33|Check own KPIs and goals|0.2|XM|me.kpis|D|-|A|
|EMP34|Find who reports to whom|0.3|EM|me.org|D|-|A|
|EMP35|Report a safety incident|0.01|PM|me.report-incident|D|-|A|
|EMP36|Request an air ticket|0.03|EP|requests.asks|D|-|A|
|EMP37|Raise a question to HR|0.1|WE|requests.asks|D|-|A|
|EMP38|Check holidays and own calendar|0.5|M|me.calendar|D|-|A|
|EMP39|Submit resignation, start exit|0.003|EP|requests.asks|d|F|A|
|EMP40|Request salary advance or loan|0.02|WE|requests.asks|d|F|A|
|EMP41|Book meeting room or visitor pass|0.5|EW|-|N|F|X|
|EMP42|Request business travel booking|0.05|WE|-|N|F|A|
|EMP43|Raise a purchase request|0.1|EW|-|N|F|A|
|EMP44|Request a document copy from archive|0.1|EW|people.documents!|N|R|A|

### 5.2 Line manager (demo 8, 250: 30)

|ID|Job|f/wk|Today|Area|St|Exit|Sc|
|---|---|--:|---|---|:-:|---|---|
|LM01|Approve or decline leave|3|WEM|time.requests|D|-|A|
|LM02|See who is off this week|2|XW|time.balances|D|-|A|
|LM03|Check team attendance today|5|MW|ops.team-today|D|-|A|
|LM04|Approve overtime|1|WE|time.overtime|D|-|A|
|LM05|Approve attendance correction|0.5|WE|time.corrections!|N|R|A|
|LM06|Plan weekly roster|1|XW|ops.schedules|D|-|A|
|LM07|Find cover for a gap|0.8|W|ops.schedules|d|F|A|
|LM08|Assign tasks to team|5|WM|ops.tasks|D|-|A|
|LM09|Follow up task deadlines|4|WM|ops.tasks|D|-|A|
|LM10|Approve staff expense claim|1|EW|requests.waiting|D|-|A|
|LM11|Approve letter or other staff request|0.5|E|requests.waiting|D|-|A|
|LM12|Request a new hire|0.05|E|requests.hire|D|-|A|
|LM13|Score a candidate after interview|0.3|EM|people.board!|N|R|A|
|LM14|Run probation review|0.1|PE|me.team-reviews|d|F|A|
|LM15|Write appraisal for each report|0.15|XE|me.team-reviews|D|-|A|
|LM16|Set goals and KPIs for team|0.2|XM|me.team-reviews|d|F|A|
|LM17|Hold and note a one-to-one|1|M|-|N|F|A|
|LM18|Draft a warning or recognition|0.05|PE|people.warnings!|N|R|A|
|LM19|Request equipment for a joiner|0.05|E|me.ask|D|-|A|
|LM20|Request access for a joiner|0.05|E|requests.access|D|-|A|
|LM21|Approve a purchase request|0.3|EW|-|N|F|A|
|LM22|Code and approve supplier invoice|0.3|E|-|N|FC|A|
|LM23|Check team budget against actual|0.3|X|reports.cost-budget!|N|R|A|
|LM24|Read team KPI summary|0.5|XM|ops.team-today|d|F|A|
|LM25|Hand decisions to cover while away|0.03|EW|requests.cover|D|-|A|
|LM26|Send team announcement|0.5|WE|ops.announcements|D|-|A|
|LM27|Message team and direct reports|15|W|ops.messages|D|M|A|
|LM28|See which papers expire in team|0.2|M|-|N|F|A|
|LM29|Report an incident for a staff member|0.02|P|me.report-incident|D|-|A|
|LM30|Run a meeting and record actions|3|M|-|N|F|A|
|LM31|Escalate an item to HR or GM|0.5|WM|~item|d|F|A|
|LM32|Approve a salary raise proposal|0.03|XE|people.comp-plan!|N|R|A|
|LM33|Check a worker's site credentials|1|XP|-|N|F|P|

### 5.3 HR manager (demo 1, 250: 1)

|ID|Job|f/wk|Today|Area|St|Exit|Sc|
|---|---|--:|---|---|:-:|---|---|
|HRM01|Triage the HR priority board|10|ME|~home|D|-|A|
|HRM02|Decide escalated leave|1|E|time.requests|D|-|A|
|HRM03|Sign letters as first signer|2|PE|people.letters|D|L|A|
|HRM04|Approve a hiring request|0.3|E|people.hiring-requests|D|-|A|
|HRM05|Check hiring budget|0.2|X|people.hiring-budget|D|-|A|
|HRM06|Approve an offer|0.3|EP|people.offers|D|-|A|
|HRM07|Review candidate shortlist|0.5|EX|people.board|D|-|A|
|HRM08|Interview and schedule candidates|0.8|MEW|people.board|d|I|A|
|HRM09|Decide probation outcome|0.15|E|people.probation|D|-|A|
|HRM10|Review pay run variances|0.25|XH|pay.gate|D|-|A|
|HRM11|Hand pay run to GM for sign-off|0.25|XE|pay.approve|D|-|A|
|HRM12|Approve salary revision|0.15|EX|pay.revisions|D|-|A|
|HRM13|Approve loan or advance|0.15|E|pay.loans|D|L|A|
|HRM14|Approve final settlement|0.1|XE|pay.settlements|D|L|A|
|HRM15|Decide a warning|0.1|PE|people.warnings|D|L|A|
|HRM16|Handle a grievance or dispute|0.2|M|people.helpdesk|d|F|A|
|HRM17|Watch visa, ID and card expiry|3|XG|people.expiring|D|-|A|
|HRM18|Review Emiratisation ratio|0.2|XG|people.emiratisation|D|S|A|
|HRM19|Check MOHRE dates and compliance|0.5|GX|people.compliance|D|S|A|
|HRM20|Prepare an inspection pack|0.05|DP|reports.inspection|D|-|A|
|HRM21|Update policies and guidelines|0.1|DE|people.policies|D|-|A|
|HRM22|Set leave and overtime rules|0.05|X|setup.leave|D|L|A|
|HRM23|Run compensation planning|0.05|X|people.comp-plan|D|-|A|
|HRM24|Plan workforce and headcount|0.1|X|people.workforce-plan|D|-|A|
|HRM25|Review headcount and turnover|0.5|X|reports.headcount|D|-|A|
|HRM26|Send HR dashboard to GM|0.25|XM|reports.dashboard-hr|D|-|A|
|HRM27|Review the audit trail|0.2|M|reports.audit|D|-|A|
|HRM28|Decide an access or role change|0.2|E|setup.access-requests|D|-|A|
|HRM29|Set who signs what|0.02|M|setup.who-signs|D|-|A|
|HRM30|Run an appraisal cycle|0.1|X|people.appraisals|D|-|A|
|HRM31|Plan and track training|0.1|X|people.training|d|F|A|
|HRM32|Run an engagement survey|0.02|E|people.surveys|D|-|A|
|HRM33|Read exit interviews|0.05|P|people.exit|D|-|A|
|HRM34|Approve resignation and clearance|0.1|E|people.end|D|-|A|
|HRM35|Answer a data-subject request|0.02|E|setup.privacy-requests|D|L|A|
|HRM36|Renew health insurance|0.05|IE|people.insurance|d|I|A|
|HRM37|Review safety incidents|0.05|P|people.incidents|D|-|A|
|HRM38|Brief the GM on people matters|1|M|reports.owner-brief|D|-|A|
|HRM39|Approve a bonus or commission run|0.1|X|pay.bonus|D|-|A|
|HRM40|Approve a rule change|0.02|M|setup.rule-change|D|-|A|

### 5.4 HR officer (demo 1, 250: 3)

|ID|Job|f/wk|Today|Area|St|Exit|Sc|
|---|---|--:|---|---|:-:|---|---|
|HRO01|Add a new employee record|0.4|XH|people.new-employee|D|-|A|
|HRO02|Import staff from a spreadsheet|0.02|X|setup.import|d|B|A|
|HRO03|Update employee details|1|XH|people.everyone|D|-|A|
|HRO04|Process a profile change request|0.5|E|people.profile-changes|D|-|A|
|HRO05|Record leave on behalf of staff|1|WE|time.leave-for|D|-|A|
|HRO06|Maintain leave balances|1|XH|time.balances|D|-|A|
|HRO07|Fix punches and corrections|3|XM|time.corrections|D|-|A|
|HRO08|Match clock-ins to shifts|2|X|time.punches|D|-|A|
|HRO09|Collect and scan staff documents|1.5|PEW|people.documents|d|C|A|
|HRO10|Track visa applications|2|GXW|people.visas|d|S|A|
|HRO11|Track labour card, Emirates ID renewals|2|GX|people.visas|d|S|A|
|HRO12|Draft letters, salary certificate, NOC|3|PE|people.letters|D|-|A|
|HRO13|Send documents for e-signature|1|E|people.signing-links|D|L|A|
|HRO14|Verify an issued letter for others|0.3|E|people.letter-check|D|-|A|
|HRO15|Run joiner onboarding|0.8|XM|people.joiners|D|-|A|
|HRO16|Run leaver offboarding|0.4|XM|people.leavers|D|-|A|
|HRO17|Calculate final settlement|0.15|X|pay.settlements|D|L|A|
|HRO18|Prepare payroll inputs|1|X|pay.run|D|-|A|
|HRO19|Reconcile overtime to payroll|0.5|X|time.overtime|D|-|A|
|HRO20|Fix bank details before pay|0.4|WX|pay.run|D|-|A|
|HRO21|Generate the salary file|0.25|BH|pay.file|D|S|A|
|HRO22|Release payslips to staff|0.25|E|pay.advice|D|-|A|
|HRO23|Process deductions and loans|0.5|X|pay.deductions|D|L|A|
|HRO24|Process expense claims for pay|1|XE|pay.expenses|D|-|A|
|HRO25|Process traffic fines|0.3|PX|pay.fines|d|F|A|
|HRO26|Add or remove an insurance member|0.5|IE|people.insurance|d|I|A|
|HRO27|Track ILOE subscription|0.2|G|people.iloe|d|IS|A|
|HRO28|Record air ticket entitlement|0.4|WE|people.travel|D|-|A|
|HRO29|Answer staff HR questions|8|WME|people.helpdesk|D|-|A|
|HRO30|Work the staff request queue|5|EW|people.staff-requests|D|-|A|
|HRO31|Advertise a job|0.5|E|people.vacancies|d|I|A|
|HRO32|Schedule interviews|0.5|EW|people.board|d|I|A|
|HRO33|Prepare an offer letter|0.2|E|people.offers|D|-|A|
|HRO34|Track probation dates|0.5|X|people.probation|D|-|A|
|HRO35|Record a warning|0.1|P|people.warnings|D|-|A|
|HRO36|Maintain the org chart|0.2|X|people.org|D|-|A|
|HRO37|Maintain positions and grades|0.1|X|people.positions|D|-|A|
|HRO38|Maintain rosters and schedules|1|X|time.roster|D|-|A|
|HRO39|Run HR reports for management|1|X|reports.all|D|-|A|
|HRO40|Prepare Emiratisation data|0.2|X|people.emiratisation|D|S|A|
|HRO41|File personnel records|2|PD|people.documents|d|C|A|
|HRO42|Track training completion|0.3|X|people.training|d|F|A|
|HRO43|Answer a government letter|0.1|GE|people.gov-letters|D|S|A|
|HRO44|Publish policies, track reads|0.1|D|people.policies|D|-|A|
|HRO45|Record a safety incident|0.05|P|people.incidents|D|-|A|
|HRO46|Send announcements|0.5|WE|ops.announcements|D|-|A|
|HRO47|Register pension for nationals|0.3|G|people.pension|d|LS|A|
|HRO48|Generate a report as PDF or Excel|1|X|reports.all|D|-|A|

### 5.5 General manager (demo 1, 250: 1)

|ID|Job|f/wk|Today|Area|St|Exit|Sc|
|---|---|--:|---|---|:-:|---|---|
|GM01|See company status today|7|M|~home|D|-|A|
|GM02|Sign off the pay run|0.25|XH|pay.approve|D|-|A|
|GM03|Approve a hiring request|0.3|E|people.hiring-requests|D|-|A|
|GM04|Approve a senior offer|0.15|E|people.offers|D|-|A|
|GM05|See what each person is doing|5|M|ops.team-today|D|-|A|
|GM06|Review company tasks and deadlines|3|WM|ops.tasks|D|-|A|
|GM07|Sign letters as final signer|1|P|people.letters|D|L|A|
|GM08|Approve leave of direct reports|0.5|EW|time.requests|D|-|A|
|GM09|Approve a final settlement|0.1|E|pay.settlements|D|-|A|
|GM10|Approve a salary revision|0.1|E|pay.revisions|D|-|A|
|GM11|Approve a bonus run|0.1|E|pay.bonus|D|-|A|
|GM12|Review the executive dashboard|1|XM|reports.dashboard-exec|D|-|A|
|GM13|Review budget against actual|0.5|X|reports.cost-budget|d|F|A|
|GM14|Review the payroll forecast|0.1|X|reports.forecast|D|-|A|
|GM15|Approve staff expense claims|1|EW|pay.expenses|D|-|A|
|GM16|Approve a purchase order or supplier payment|1.5|EB|-|N|F|A|
|GM17|Approve a policy change|0.1|E|people.policies|D|-|A|
|GM18|Prepare the board report|0.1|XP|reports.board-pack|D|-|A|
|GM19|Review fines and compliance exposure|0.2|M|reports.owner-brief|D|-|A|
|GM20|Give final approval to access change|0.1|E|setup.access-requests|D|-|A|
|GM21|Message the leadership team|10|W|ops.messages|D|M|A|
|GM22|Read the audit trail|0.1|M|reports.audit|D|-|A|
|GM23|Hold a meeting, record actions|4|M|-|N|F|A|
|GM24|Approve a contract with a supplier|0.3|EP|-|N|F|A|
|GM25|Review company goals and KPIs|0.5|XM|people.goals|d|F|A|
|GM26|Approve the Emiratisation plan|0.05|X|people.emiratisation|D|S|A|

### 5.6 Finance officer / accountant (demo 2, 250: 6)

|ID|Job|f/wk|Today|Area|St|Exit|Sc|
|---|---|--:|---|---|:-:|---|---|
|FIN01|Receive payroll summary to post|0.25|EX|reports.journal!|N|R|A|
|FIN02|Post payroll journal to the ledger|0.25|XA|setup.gl!|N|RI|A|
|FIN03|Reconcile payroll bank statement|0.25|BX|pay.recon!|N|R|A|
|FIN04|Record a supplier invoice|8|EA|-|N|FC|A|
|FIN05|Match invoice to order and receipt|3|EA|-|N|F|A|
|FIN06|Code expenses and VAT|8|XA|-|N|FL|A|
|FIN07|Route invoice for approval|5|EA|-|N|F|A|
|FIN08|Prepare a supplier payment batch|1|XB|-|N|FS|A|
|FIN09|Pay staff expense claims|1|X|pay.expenses!|N|R|A|
|FIN10|Handle petty cash|3|XP|-|N|F|A|
|FIN11|Reconcile company bank accounts|1|BX|-|N|F|A|
|FIN12|Run the month-end checklist|0.25|X|-|N|F|A|
|FIN13|Post journals and accruals|2|XA|-|N|F|A|
|FIN14|Post gratuity and leave accruals|0.25|X|pay.gratuity-provision!|N|R|A|
|FIN15|Keep the fixed-asset register|0.5|XA|it.assets!|N|F|A|
|FIN16|Prepare the VAT return|0.15|XAG|-|N|FSL|A|
|FIN17|Compute corporate tax|0.03|XA|-|N|FL|A|
|FIN18|Issue and receive e-invoices|2|A|-|N|IL|A|
|FIN19|Check budget against actual|0.5|X|reports.cost-budget!|N|R|A|
|FIN20|Forecast cash and payments|0.5|X|reports.forecast!|N|R|A|
|FIN21|Allocate cost to centres|0.5|X|people.centres!|N|R|A|
|FIN22|Onboard a supplier, check IBAN|1|EX|-|N|F|A|
|FIN23|Reconcile a supplier statement|0.5|EX|-|N|F|A|
|FIN24|Answer an auditor request|0.3|ED|reports.inspection!|N|R|A|
|FIN25|Produce management accounts|0.25|XA|-|N|F|A|
|FIN26|Report employer cost|0.25|X|reports.employer-cost!|N|R|A|
|FIN27|Recharge fines and Salik|0.5|X|pay.fines!|N|R|A|
|FIN28|Keep the staff loan ledger|0.25|X|pay.loans!|N|R|A|
|FIN29|Check the salary file to bank debit|0.25|B|pay.file!|N|R|A|
|FIN30|File invoices and contracts|3|DE|people.documents!|N|R|A|
|FIN31|Lock a period and keep the trail|0.25|M|reports.audit!|N|R|A|
|FIN32|Export to the accounting system|0.5|X|setup.erp!|N|RI|A|

### 5.7 IT manager (demo 1, 250: 2)

|ID|Job|f/wk|Today|Area|St|Exit|Sc|
|---|---|--:|---|---|:-:|---|---|
|IT01|Triage IT requests|10|EM|it.requests|D|-|A|
|IT02|Fulfil an equipment request|5|M|it.requests|D|-|A|
|IT03|Track IT stock|2|X|it.stock|D|-|A|
|IT04|Maintain equipment records|3|X|it.assets|D|-|A|
|IT05|Assign or recover an asset|0.5|X|it.assets|D|-|A|
|IT06|Create or disable a user account|1.5|M|setup.users|d|I|A|
|IT07|Grant an access request|1|E|setup.access-requests|D|-|A|
|IT08|Review access periodically|0.1|X|setup.review|D|-|A|
|IT09|Manage roles and permissions|0.2|M|setup.roles|D|-|A|
|IT10|Manage API keys and webhooks|0.1|M|setup.keys|D|-|A|
|IT11|Report IT metrics to the GM|0.25|X|reports.it-dashboard|D|-|A|
|IT12|Handle a fault ticket|8|EM|-|N|F|A|
|IT13|Track software licences|0.5|X|-|N|F|A|
|IT14|Run joiner IT setup tasks|0.5|XM|ops.my-tasks|D|-|A|
|IT15|Revoke access for a leaver|0.4|XM|ops.my-tasks|D|-|A|
|IT16|Set up auditor access|0.02|M|setup.auditor|D|-|A|
|IT17|Set privacy and retention rules|0.05|M|setup.privacy|D|-|A|
|IT18|Migrate or import data|0.05|X|setup.import|d|B|A|
|IT19|Connect the ERP or ledger|0.05|M|setup.erp|d|I|A|
|IT20|Connect chat, WhatsApp, email-in|0.05|M|setup.whatsapp|d|I|A|
|IT21|Set up sign-in and SSO|0.03|M|setup.signin|D|-|A|
|IT22|Order IT equipment|0.5|E|-|N|F|A|
|IT23|Approve an IT supplier invoice|0.3|E|-|N|FC|A|
|IT24|Message staff and announce downtime|8|W|ops.messages|D|M|A|
|IT25|Maintain attendance devices|0.2|M|setup.devices|D|I|A|
|IT26|Report a security incident|0.05|E|-|N|F|A|

### 5.8 Branch manager (demo 2, 250: 6)

|ID|Job|f/wk|Today|Area|St|Exit|Sc|
|---|---|--:|---|---|:-:|---|---|
|BM01|Check roster cover before opening|5|XW|ops.schedules|d|F|A|
|BM02|Approve branch leave with cover|3|W|time.requests|d|F|A|
|BM03|Plan the branch rota|1|X|ops.schedules|D|-|A|
|BM04|See branch attendance today|5|M|ops.team-today|D|-|A|
|BM05|Approve branch overtime|1|WE|time.overtime|D|-|A|
|BM06|Count cash and request float|5|P|-|N|F|X|
|BM07|Approve branch expenses|1|EW|requests.waiting|D|-|A|
|BM08|Raise a branch purchase request|1|WE|-|N|F|A|
|BM09|Report a maintenance issue|2|WM|-|N|F|X|
|BM10|Request branch staffing|0.1|E|requests.hire|D|-|A|
|BM11|Move staff between branches|0.1|W|people.transfers!|N|R|A|
|BM12|Review branch KPIs and targets|1|XM|people.goals!|N|R|A|
|BM13|Read branch cost report|0.25|X|reports.departments!|N|R|A|
|BM14|Report a branch incident|0.1|P|me.report-incident|D|-|A|
|BM15|Log branch vehicle use|0.3|P|-|N|F|A|
|BM16|Renew a branch permit|0.05|G|-|N|FS|A|
|BM17|Send branch announcements|0.5|W|ops.announcements|D|-|A|
|BM18|Hand documents to the PRO|0.5|WP|-|N|F|A|
|BM19|Escalate a staff issue to HR|1|W|~item|d|F|A|
|BM20|Induct a branch joiner|0.1|M|ops.tasks|d|F|A|
|BM21|Run the branch month-end checks|0.25|XP|-|N|F|A|
|BM22|Compare branch schedule to attendance|2|X|time.against|D|-|A|
|BM23|Approve branch attendance corrections|0.5|W|time.corrections!|N|R|A|
|BM24|Review branch producer licences|0.3|X|-|N|FS|I|
|BM25|Track branch staff regulated licences|0.3|X|-|N|F|I|
|BM26|Log site attendance by geofence|5|M|-|N|FM|P|
|BM27|Record crew overtime on site|2|XP|time.crew|d|F|P|
|BM28|Assign bed space in staff housing|0.3|X|-|N|F|P|
|BM29|Issue and track PPE|0.5|P|-|N|F|P|

### 5.9 Office administrator / PRO coordinator (demo 1, 250: 3)

|ID|Job|f/wk|Today|Area|St|Exit|Sc|
|---|---|--:|---|---|:-:|---|---|
|ADM01|Submit a visa application|1.5|G|people.visas!|N|RS|A|
|ADM02|Track visa and ID status at portals|3|GW|people.visas!|N|RS|A|
|ADM03|Renew labour cards and permits|1|G|people.visas!|N|RS|A|
|ADM04|Book medical test and ID biometrics|1|WG|-|N|FS|A|
|ADM05|Send a courier or typing-centre run|3|WP|-|N|FM|A|
|ADM06|Attest or translate a document|0.5|WP|people.documents!|N|RS|A|
|ADM07|Renew trade licence or chamber record|0.1|G|-|N|FS|A|
|ADM08|Enrol staff in insurance, file a claim|1|IE|people.insurance!|N|RI|A|
|ADM09|Prepare company letters|2|PE|people.letters!|N|R|A|
|ADM10|Get quotations and pay gov fees|1|WE|-|N|F|A|
|ADM11|Share a case package with a vendor|0.5|E|-|N|F|A|
|ADM12|Keep the document register|2|DP|people.documents!|N|R|A|
|ADM13|Scan, file and index documents|5|PD|people.documents!|N|RC|A|
|ADM14|Track expiry of company documents|1|X|people.doc-expiry!|N|R|A|
|ADM15|Book travel and hotel for executives|1|WE|-|N|F|A|
|ADM16|Book rooms and receive visitors|3|WE|-|N|F|X|
|ADM17|Order office supplies|1|WX|-|N|F|A|
|ADM18|Handle petty cash and receipts|2|XP|-|N|F|A|
|ADM19|Manage car registration, Salik, fines|1|XG|pay.fines!|N|RF|A|
|ADM20|Log incoming and outgoing mail|3|PX|-|N|F|X|
|ADM21|Prepare ID and access cards|0.3|M|-|N|F|X|
|ADM22|Organise a company event|0.1|WE|-|N|F|X|
|ADM23|Manage the GM calendar|5|EW|me.calendar|d|FI|A|
|ADM24|Draft GM letters and minutes|3|E|-|N|F|A|
|ADM25|Collect signatures on paper|3|P|me.sign|d|F|A|
|ADM26|Submit a request for another person|1|W|me.ask|d|F|A|
|ADM27|Pay utility and tenancy bills|0.5|G|-|N|FS|A|
|ADM28|Coordinate with banks on signatories|0.2|EB|-|N|FS|A|
|ADM29|Answer staff visa and ID questions|3|W|ops.messages|D|M|A|
|ADM30|Keep the furniture and asset list|0.3|X|it.assets!|N|R|A|
|ADM31|Read and forward a MOHRE notice|0.5|GW|people.gov-letters!|N|RS|A|
|ADM32|Remind staff of expiring papers|2|W|people.expiring!|N|R|A|

### 5.10 Chairman / owner (demo 1, 250: 1)

|ID|Job|f/wk|Today|Area|St|Exit|Sc|
|---|---|--:|---|---|:-:|---|---|
|CHR01|Check the company status board|3|WM|~status|D|-|A|
|CHR02|Read the monthly owner brief|0.25|EX|reports.owner-brief!|N|R|A|
|CHR03|Read the board pack|0.1|EP|reports.board-pack!|N|R|A|
|CHR04|Approve major spend or a contract|0.3|EW|-|N|F|A|
|CHR05|Approve a senior hire or pay|0.1|E|people.offers!|N|R|A|
|CHR06|Review financial statements|0.25|XE|-|N|F|A|
|CHR07|Ask the GM a question|3|W|ops.messages!|N|R|A|
|CHR08|Check compliance and fine exposure|0.1|M|reports.owner-brief!|N|R|A|
|CHR09|Sign a resolution|0.3|PE|me.sign!|N|R|A|
|CHR10|Review budget and payroll forecast|0.2|X|reports.forecast!|N|R|A|
|CHR11|Receive a weekly digest|1|WE|setup.whatsapp!|N|R|A|
|CHR12|Review Emiratisation exposure|0.1|M|people.emiratisation!|N|R|A|

### 5.11 Compliance and licence register officer (demo 1, 250: 2)

|ID|Job|f/wk|Today|Area|St|Exit|Sc|
|---|---|--:|---|---|:-:|---|---|
|REG01|Keep the regulated-role register|1|X|people.doc-expiry!|N|RF|A|
|REG02|Track regulator approval of a person|0.2|GX|-|N|FS|A|
|REG03|Block duties when a licence lapses|0.3|X|-|N|F|A|
|REG04|Keep the training and acknowledgement log|1|X|people.policies!|N|R|A|
|REG05|Prepare a regulatory staff return|0.2|XG|people.emiratisation!|N|RS|A|
|REG06|Prepare an auditor or inspection pack|0.1|D|reports.inspection!|N|R|A|
|REG07|Review conflict-of-interest declarations|0.1|X|-|N|F|A|
|REG08|Build an evidence binder for a dispute|0.05|D|-|N|F|A|
|REG09|Review ghost-employee and IBAN flags|0.5|XM|reports.anomalies!|N|R|A|
|REG10|Evidence an access recertification|0.1|X|reports.audit!|N|R|A|
|REG11|Receive a whistleblower report|0.02|E|-|N|F|A|

### 5.12 Agency and commission administrator (insurer) (demo 0, 250: 4)

|ID|Job|f/wk|Today|Area|St|Exit|Sc|
|---|---|--:|---|---|:-:|---|---|
|AGT01|Register an agent or broker|0.5|XEG|-|N|FS|I|
|AGT02|Load a production statement|2|XE|-|N|FB|I|
|AGT03|Calculate commission per policy|3|X|pay.commission!|N|RF|I|
|AGT04|Hold back and claw back on cancellation|1|X|-|N|F|I|
|AGT05|Approve a commission run|0.25|E|pay.bonus!|N|R|I|
|AGT06|Pay agent commission, with VAT|0.25|XB|-|N|FS|I|
|AGT07|Reconcile a broker statement|1|EX|-|N|F|I|
|AGT08|Answer an agent commission dispute|2|WE|-|N|F|I|
|AGT09|Issue a commission statement|0.5|X|-|N|F|I|
|AGT10|Track agent contract and renewal|0.5|XD|-|N|F|I|
|AGT11|Report production by agent|1|X|-|N|F|I|

### 5.13 Claims and underwriting staff (insurer) (demo 0, 250: 60)

|ID|Job|f/wk|Today|Area|St|Exit|Sc|
|---|---|--:|---|---|:-:|---|---|
|CLU01|Check own licence and CPD status|0.1|E|me.papers-expiring|d|F|I|
|CLU02|Log CPD or training hours|0.1|X|-|N|F|I|
|CLU03|Acknowledge code of conduct|0.1|E|me.policies|D|-|I|
|CLU04|Ask for an authority-limit change|0.05|E|me.ask|d|F|I|
|CLU05|Hand over open files for leave|0.2|W|ops.my-tasks|d|F|I|

## 6. Coverage score

Formula. Weight of a job: w = f x h, where f is the estimated times per week per
person in the role and h the headcount of the role (section 4). Credit c: N 0, d
0.5, D 1, B 1, V 1 (strict). Has-an-area score = sum(w x c) / sum(w) over the
rows in the segment. Verified score = the same sum with c = 1 only for V. Three
segments: S1 the demo bank (scope A rows, h = demo); S2 a 250-person bank or SME
(scope A, h = 250); S3 a 250-person insurer (scope A and I, h = 250). All f and
250-person h are estimates, so every score below is an estimate.

Worked example: 'Message a colleague' is 15 x 250 = 3,750 in S2 and 15 x 31 =
465 in S1; status D, credit 1, so it adds 3,750 to both the numerator and the
denominator of S2.

### 6.1 S1: Demo bank, 31 staff

|Role|Jobs|sum w|sum w x c|Score|
|---|--:|--:|--:|--:|
|Employee|43|1,142.1|1,033.0|90.4%|
|Line manager|32|371.4|315.2|84.9%|
|HR manager|40|23.3|22.7|97.5%|
|HR officer|48|47.0|42.0|89.2%|
|General manager|26|37.1|30.8|83.0%|
|Finance, accountant|32|89.0|0.0|0.0%|
|IT manager|26|42.3|32.2|76.0%|
|Branch manager|21|47.5|30.5|64.2%|
|Office admin, PRO|28|46.1|7.5|16.3%|
|Chairman, owner|12|8.7|3.0|34.5%|
|Compliance, licences|11|3.6|0.0|0.0%|
|**All**|319|1,858.1|1,516.8|**81.6%**|

Arithmetic: 1,516.8 / 1,858.1 = 81.6% strict; with partly covered jobs counted
in full, 1,634.7 / 1,858.1 = 88.0%. Verified: 0 / 1,858.1 = 0.0%. Backed: 0.0%.

### 6.2 S2: 250 people, bank or SME

|Role|Jobs|sum w|sum w x c|Score|
|---|--:|--:|--:|--:|
|Employee|43|9,210.8|8,330.4|90.4%|
|Line manager|32|1,392.9|1,182.0|84.9%|
|HR manager|40|23.3|22.7|97.5%|
|HR officer|48|141.1|125.9|89.2%|
|General manager|26|37.1|30.8|83.0%|
|Finance, accountant|32|266.9|0.0|0.0%|
|IT manager|26|84.7|64.3|76.0%|
|Branch manager|21|142.5|91.5|64.2%|
|Office admin, PRO|28|138.3|22.5|16.3%|
|Chairman, owner|12|8.7|3.0|34.5%|
|Compliance, licences|11|7.1|0.0|0.0%|
|**All**|319|11,453.3|9,873.1|**86.2%**|

Arithmetic: 9,873.1 / 11,453.3 = 86.2% strict; with partly covered jobs counted
in full, 10,681.1 / 11,453.3 = 93.3%. Verified: 0 / 11,453.3 = 0.0%. Backed:
0.0%.

### 6.3 S3: 250-person insurer

|Role|Jobs|sum w|sum w x c|Score|
|---|--:|--:|--:|--:|
|Employee|43|9,210.8|8,330.4|90.4%|
|Line manager|32|1,392.9|1,182.0|84.9%|
|HR manager|40|23.3|22.7|97.5%|
|HR officer|48|141.1|125.9|89.2%|
|General manager|26|37.1|30.8|83.0%|
|Finance, accountant|32|266.9|0.0|0.0%|
|IT manager|26|84.7|64.3|76.0%|
|Branch manager|23|146.1|91.5|62.6%|
|Office admin, PRO|28|138.3|22.5|16.3%|
|Chairman, owner|12|8.7|3.0|34.5%|
|Compliance, licences|11|7.1|0.0|0.0%|
|Agency, commission|11|48.0|0.0|0.0%|
|Claims, underwriting|5|33.0|16.5|50.0%|
|**All**|337|11,537.9|9,889.6|**85.7%**|

Arithmetic: 9,889.6 / 11,537.9 = 85.7% strict; with partly covered jobs counted
in full, 10,708.1 / 11,537.9 = 92.8%. Verified: 0 / 11,537.9 = 0.0%. Backed:
0.0%.

### 6.4 Sensitivity: chat dominates

S1: chat jobs weigh 727.0 of 1,858.1 (39.1%). Chat halved: 77.2%. Chat removed:
69.8%.

S2: chat jobs weigh 5,226.0 of 11,453.3 (45.6%). Chat halved: 82.1%. Chat
removed: 74.6%.

Unweighted: 213 of 337 applicable jobs have an area (63.2%); 166 of them fully
(49.3%).

## 7. The top 40 uncovered jobs

Uncovered means status N and scope A, ranked by the 250-person weight (S2). Ties
keep table order. The share column is the weight as a percentage of the S2
total; moving the job to D adds that many points to S2.

|#|ID|Job|w 250|w 31|Share|Exit|
|--:|---|---|--:|--:|--:|---|
|1|LM30|Run a meeting and record actions|90.0|24.0|0.79%|F|
|2|EMP15|Submit overtime worked for approval|75.0|9.3|0.65%|R|
|3|FIN04|Record a supplier invoice|48.0|16.0|0.42%|FC|
|4|FIN06|Code expenses and VAT|48.0|16.0|0.42%|FL|
|5|LM17|Hold and note a one-to-one|30.0|8.0|0.26%|F|
|6|FIN07|Route invoice for approval|30.0|10.0|0.26%|F|
|7|EMP26|Report an IT fault|25.0|3.1|0.22%|F|
|8|EMP43|Raise a purchase request|25.0|3.1|0.22%|F|
|9|EMP44|Request a document copy from archive|25.0|3.1|0.22%|R|
|10|FIN05|Match invoice to order and receipt|18.0|6.0|0.16%|F|
|11|FIN10|Handle petty cash|18.0|6.0|0.16%|F|
|12|FIN30|File invoices and contracts|18.0|6.0|0.16%|R|
|13|IT12|Handle a fault ticket|16.0|8.0|0.14%|F|
|14|LM05|Approve attendance correction|15.0|4.0|0.13%|R|
|15|ADM13|Scan, file and index documents|15.0|5.0|0.13%|RC|
|16|EMP42|Request business travel booking|12.5|1.6|0.11%|F|
|17|FIN13|Post journals and accruals|12.0|4.0|0.10%|F|
|18|FIN18|Issue and receive e-invoices|12.0|4.0|0.10%|IL|
|19|LM13|Score a candidate after interview|9.0|2.4|0.08%|R|
|20|LM21|Approve a purchase request|9.0|2.4|0.08%|F|
|21|LM22|Code and approve supplier invoice|9.0|2.4|0.08%|FC|
|22|LM23|Check team budget against actual|9.0|2.4|0.08%|R|
|23|ADM02|Track visa and ID status at portals|9.0|3.0|0.08%|RS|
|24|ADM05|Send a courier or typing-centre run|9.0|3.0|0.08%|FM|
|25|ADM24|Draft GM letters and minutes|9.0|3.0|0.08%|F|
|26|LM28|See which papers expire in team|6.0|1.6|0.05%|F|
|27|FIN08|Prepare a supplier payment batch|6.0|2.0|0.05%|FS|
|28|FIN09|Pay staff expense claims|6.0|2.0|0.05%|R|
|29|FIN11|Reconcile company bank accounts|6.0|2.0|0.05%|F|
|30|FIN22|Onboard a supplier, check IBAN|6.0|2.0|0.05%|F|
|31|BM08|Raise a branch purchase request|6.0|2.0|0.05%|F|
|32|BM12|Review branch KPIs and targets|6.0|2.0|0.05%|R|
|33|ADM09|Prepare company letters|6.0|2.0|0.05%|R|
|34|ADM12|Keep the document register|6.0|2.0|0.05%|R|
|35|ADM18|Handle petty cash and receipts|6.0|2.0|0.05%|F|
|36|ADM32|Remind staff of expiring papers|6.0|2.0|0.05%|R|
|37|ADM01|Submit a visa application|4.5|1.5|0.04%|RS|
|38|GM23|Hold a meeting, record actions|4.0|4.0|0.03%|F|
|39|FIN15|Keep the fixed-asset register|3.0|1.0|0.03%|F|
|40|FIN19|Check budget against actual|3.0|1.0|0.03%|R|

The 40 jobs hold 676.0 of S2 weight (5.9%). All 110 uncovered applicable jobs
hold 6.7%.

### 7.1 Uncovered jobs that only an insurer has

|ID|Job|w 250|Exit|
|---|---|--:|---|
|AGT03|Calculate commission per policy|12.0|RF|
|AGT02|Load a production statement|8.0|FB|
|AGT08|Answer an agent commission dispute|8.0|F|
|CLU02|Log CPD or training hours|6.0|F|
|AGT04|Hold back and claw back on cancellation|4.0|F|
|AGT07|Reconcile a broker statement|4.0|F|
|AGT11|Report production by agent|4.0|F|
|AGT01|Register an agent or broker|2.0|FS|
|AGT09|Issue a commission statement|2.0|F|
|AGT10|Track agent contract and renewal|2.0|F|
|BM24|Review branch producer licences|1.8|FS|
|BM25|Track branch staff regulated licences|1.8|F|
|AGT05|Approve a commission run|1.0|R|
|AGT06|Pay agent commission, with VAT|1.0|FS|

### 7.2 The biggest partly covered jobs

Residual = w x (1 - credit) for status d. Clocking in and out alone is the
largest single residual: the phone clock-in screen (time.phone,
time/more/Clock.tsx) is open to hr, gm and it only, and employees get a
read-only time card (time/extra/MyTimeCard.tsx). Read from the code, not walked.
It outranks every Track 1 step, so the clock-in integration belongs beside step
1 in the build order.

|ID|Job|Residual 250|Exit|
|---|---|--:|---|
|EMP10|Clock in and out for the day|625.0|IM|
|EMP12|Request a work-from-home day|25.0|F|
|EMP11|Ask for attendance correction|18.8|F|
|EMP21|Submit expense claim with receipt|18.8|C|
|BM01|Check roster cover before opening|15.0|F|
|EMP14|Swap a shift with a colleague|12.5|F|
|LM07|Find cover for a gap|12.0|F|
|BM02|Approve branch leave with cover|9.0|F|
|EMP07|Request sick leave with certificate|7.5|C|
|LM24|Read team KPI summary|7.5|F|
|LM31|Escalate an item to HR or GM|7.5|F|
|ADM23|Manage the GM calendar|7.5|FI|

## 8. Why people leave: weight lost by cause

Weight not yet earned (N counts in full, d counts half), grouped by the first
exit code. Share of the segment total.

|Code|Cause|Jobs|S1 share|S2 share|
|---|---|--:|--:|--:|
|I|missing integration|11|4.5%|5.6%|
|F|missing feature|78|9.6%|5.4%|
|R|role cannot open it|55|3.9%|2.4%|
|C|no document capture|5|0.3%|0.3%|
|S|outside party's step|2|0.1%|0.1%|
|L|rule unsourced|1|0.0%|0.0%|
|B|bulk import|2|0.0%|0.0%|

Exit codes beyond the first (I, C, S, L) are listed on 31 rows; they matter
because a job built without them still sends people away (for example expense
claims without receipt capture).

## 9. Exits: what leaves the app, and the rule for each tool

Rule: replace (the app does the job and the old tool stops), bridge (the app
owns the record; the tool carries the last mile through an import, export or
connector) or leave (the tool stays; the app records only the result). Evidence
labels follow the research notes in docs/research: READ, NOT READ, EXCERPT,
UNVERIFIED. I re-read none of them; claims marked UNVERIFIED were not read from
a primary source by anyone on this branch.

### Email

Rule: bridge. Internal email goes (notices, approvals, chasing): items, inbox
and chat replace it (verdict points 4, 19 to 22). Outsiders stay on email: the
app sends the notice and accepts email-in to records (master feature list UQ22).
Outbound mail needs the owner's mail account (LEDGER 24c). A bank's mail gateway
and data-loss rules: UNVERIFIED.

### WhatsApp

Rule: replace internally, bridge for staff without a login. Staff chat moves to
Messages (ops.messages, status D). For people who will not open the app,
decisions by message are a bridge (setup.whatsapp, demo scene). Evidence
(channels note, READ, Meta pricing page updated 18 Nov 2026): the UAE is a
priced market; templates are the only message type outside the 24-hour window,
Arabic and English need separate templates; opt-in is required (EXCERPT only).
The UAE rate in AED was NOT FOUND. Whether a bank or insurer may keep business
chat on WhatsApp for record keeping: UNVERIFIED. CONFLICT to settle: coverage-3
skipped team chat for the bank (it has its own), while verdict point 4 demands
in-app chat; the map follows the verdict and weighs chat heavily.

### Spreadsheets

Rule: replace records, bridge analysis. Rosters, leave trackers, payroll inputs,
expiry lists and commission sheets are records and move in. Excel stays for ad
hoc analysis: every list exports to CSV and Excel (own .xlsx writer, LEDGER 24a)
and the import tool loads them (setup.import, d: bulk import needs the real
backend). 'One export' is a kernel rule.

### Shared drives

Rule: replace for HR and spend documents, bridge to the client's document
system. A document store with permissions, expiry and audit (people.documents)
replaces folders of contracts, visas and invoices. A bank or insurer will keep
its own records system; link by reference, not copy. Retention periods and PDPL
erasure against the audit chain are rule items (UQ17, SR); the PDPL note was not
re-read here. Capture (scan, photo, reading) is the gap: document reading is
queued (24a) and a browser demo cannot read arbitrary scans.

### Calendar

Rule: bridge. Leave, shifts, expiries and due dates export as feeds
(setup.calendar-feeds). Two-way booking of interviews and meetings needs a
calendar account (24e). Do not replace meeting scheduling.

### Meetings

Rule: leave; capture only the outcome. Video meetings with transcript were
skipped for the bank (H14) and the meetings note (EXCERPT only) did not
establish whether an app that embeds calls is a regulated service in the UAE
(TDRA): UNVERIFIED. The app takes the output: a person writes the actions into
tasks on an item page. An opt-in action-item capture from notes people write
themselves is allowed (24j); transcript scanning into reviews is not.

### Accounting system

Rule: bank: bridge; SME: replace if switched on. LEDGER 24d: the product keeps
its own immutable, period-locked double-entry sub-ledger and posts to the bank's
general ledger by export or API; the bank's GL stays the book of record (the
regulated book). For an SME with no accounting system the same ledger can be its
books, switched on per company. Not built: finance is queued behind a spec
(24c). UAE e-invoicing (VAT note, READ by its author, not re-read here): an
accredited provider is required on both sides (Art. 5 of MD 243/2025 as amended
by MD 197/2026; accreditation rules MD 168/2026; Peppol PINT AE). Art. 4
excludes financial services exempt from VAT, which may take much of a bank's or
insurer's own business out of e-invoicing: UNVERIFIED reading of the note's
excerpt. For a business under AED 50 million the dates read as appoint by 31
March 2027, live by 1 July 2027; so the app bridges to an accredited provider
and does not issue e-invoices itself. The VAT 201 guide (2021 edition) shows
boxes 1 to 15 for manual entry in EmaraTax; NO upload format was found.
Compliance wording stays off screens until counsel signs (24d). Insurers: VAT on
life against general insurance and corporate tax for insurers are open research
items (24l), UNVERIFIED.

### Bank portal

Rule: leave the release; bridge the files. Releasing payment is the bank's step
and outside the denominator. The app prepares the salary file (packages/wps;
status D, fix for IBANs) and takes a statement for reconciliation (pay.recon,
demo scene on a fictional statement). WPS note: the u.ae wages page was READ
(wages per Ministerial Resolution 340 of 2026); the resolution PDF itself was
NOT READ; bank SIF guides differ in field detail (DIB and Emirates Islamic READ
in excerpt; a vendor guide conflicts). Direct submission is not built (R47).
Known contradiction in LEDGER 24l: WPS wording on bank screens conflicts with
Resolution 340 excluding banks; whether it excludes insurers is an open
question. Put WPS behind the sector profile.

### Government portals (MOHRE, ICP, GDRFA, FTA EmaraTax)

Rule: leave the filing; bridge the case package, tracking and reminders. The
portal logins and terms belong to the PRO or the tax agent; a bot that logs in
is ruled out (24j). The app prepares the full case package and checklist, tracks
status and dates, and feeds the expiry feed (people.visas, people.gov-letters,
people.expiring; PRO share and quotation flow were running but are NOT merged on
this branch). MOHRE: wages and WPS read as above. FTA: VAT 201 manual entry as
above. ICP and GDRFA service rules, fees and any API access: UNVERIFIED, no
primary text on this branch. Expect these jobs to keep an exit code S for good;
the target is that the PRO never re-types.

### Insurance portals

Rule: bridge by connector or file; leave claims. Staff medical insurance
(people.insurance, ILOE tracking) is d: the census and renewal date export is
the bridge (24g item 3, 24l). The broker or insurer portal stays for enrolment
and claims. UAE regulator rules for insurers' own records and outsourcing:
UNVERIFIED; research is requested in 24l. If the client IS the insurer, its
claims and underwriting systems are its line of business and stay outside.

### Paper

Rule: replace with scan, e-signature and archive. Letters have a signing chain
and a letterhead PDF; contracts and acknowledgements go through e-signature
(me.sign, people.signing-links). Legal sufficiency of the e-signature is an SR
item (master list UQ15, exit code L). Scanning is the gap (C).

### Phone calls and meetings for chasing

Rule: replace. Every item offers assign, ask, remind, escalate, message (verdict
point 21; ~item). No change needed beyond verifying the item page (LEDGER 24:
item page is shell only).

## 10. Build order, derived from the ranking

Two tracks, because all of the weight that is covered is covered only as a demo
scene. Gains are in points of the S1 (demo) and S2 (250-person) strict score if
every uncovered applicable job in the cluster reaches D. They are upper bounds
and depend on my estimates.

### Track 0: back and verify what is already covered (first)

The ten covered jobs below carry 83.6% of all earned weight in S2. Making them
backed and verified would lift the verified score from 0.0% to 72.0% on its own,
against at most 6.7% of S2 for every uncovered applicable job combined. Chat
dominates both numbers (section 6.4), so read the order, not the percentages.

|ID|Job|w 250|St|Area|
|---|---|--:|:-:|---|
|EMP19|Message a colleague|3,750|D|ops.messages|
|EMP10|Clock in and out for the day|1,250|d|time.my-card|
|EMP20|Post in a team channel|1,000|D|ops.messages|
|EMP16|Check own tasks and deadlines|750|D|ops.my-tasks|
|EMP17|Update task status|500|D|ops.my-tasks|
|EMP18|Read company announcements|500|D|ops.announcements|
|LM27|Message team and direct reports|450|D|ops.messages|
|EMP13|Check own shift or roster|375|D|ops.my-schedule|
|LM03|Check team attendance today|150|D|ops.team-today|
|LM08|Assign tasks to team|150|D|ops.tasks|

Order inside track 0: messages and announcements, tasks and schedules, leave and
balances, payslips, clock-in with the device integration, then approvals (leave,
expense, overtime). Each needs the backend route, row-level security, an audit
entry and a browser walk as the real person on the exact commit (24c). Money
steps (pay run, reconciliation) get the independent money review.

### Track 1: the uncovered jobs, by cluster

|Step|Cluster|S1 gain|S2 gain|
|---|---|--:|--:|
|1|Seats and permissions|+3.9|+2.4|
|2|Spend and payables|+3.4|+1.8|
|3|Meetings, one-to-ones and notes|+2.1|+1.2|
|4|Ledger, close and tax|+1.3|+0.6|
|5|Fault tickets|+0.6|+0.4|
|6|Capture and registers for the PRO|+0.4|+0.2|
|7|Regulated-role register|+0.1|+0.0|
|8|The rest|+0.3|+0.2|

1. Seats and permissions: Give finance, PRO and administration, compliance and
the chairman their own roles and open the areas they already need (expense pay,
reconciliation, documents, expiry list, letters, Emiratisation, reports). No new
screens. Also lets managers open attendance corrections, candidate scoring and
team budget.

2. Spend and payables: Purchase request, approval, supplier invoice with
document reading, matching, payment batch file, petty cash, supplier onboarding
with IBAN check. This is also where the insurer's agent commission, hold-back
and clawback land. Needs the ledger rule first.

3. Meetings, one-to-ones and notes: Notes and actions that become tasks on an
item page; no transcripts.

4. Ledger, close and tax: Journals, accruals, month close, VAT worksheet,
corporate tax flags; e-invoicing by an accredited provider; export to the bank's
GL.

5. Fault tickets: IT faults and security incidents through the request catalogue
and the IT queue.

6. Capture and registers for the PRO: Document capture, the document register,
PRO case package.

7. Regulated-role register: Licence register in the expiry feed, blocked duties,
training log (insurer and bank).

8. The rest: Training log, self-appraisal, survey fill-in, purchase of assets
and similar.

Seats come first because they cost the least (a role, an assignment table and a
test) and move S1 by the most. Spend and payables are the next largest block and
the ones every bank, insurer and SME runs weekly. Partly covered jobs (7.2) run
in parallel: the clock-in integration alone is worth 5.5 points of S2.

Not in the build order on purpose: items marked X or P, anything that fails the
applicability test, and rows whose rules are not sourced (exit L): pension rate,
e-signature sufficiency, deduction limits. Every module states the manual steps
it removes (24b).

## 11. Kernel rules

Target (24f): the company relies on the app for about 90 percent of its daily
work. Modules add data and rules only; they never add a second way to do one of
these seven things.

One inbox. Every notice, approval, task and error lands in one list per person,
ordered by urgency, each opening its item. Today: home/inbox, the bell and the
Waiting lists exist as demo scenes. Rule: no module keeps its own to-do list or
sends its own email.

One request-and-signing engine. A request is a kind plus a signing chain from
the who-signs table; the requester never picks the signer; a reroute stays
inside the authority and never lands on the maker. Today: asks, setup.who-signs,
auth1's access chain, letters and e-signature are separate demo implementations.
Rule: leave, expense, letter, access, hire, purchase, commission run and
equipment are rows in one catalogue.

One item page. Anything clickable opens the same page: what it is, why, since
when, how to fix it, owner, history, next step. Today: shell only (LEDGER 24).
Rule: a feature without an item page is not done; the dead-click test enforces
it.

One document store. One place, with permissions, expiry feed, version history,
hash and virus scan; reading fills entries; nothing is posted until a person
signs off. Today: people.documents, document intake and the expiry feed exist;
capture is demo only. Rule: invoices, visas, contracts, receipts, letters and
regulator licences all live here.

One ledger. Every money posting (payroll, expenses, PRO fees, fines,
commissions, reconciliation) is an immutable, hash-chained, period-locked
journal with its source document, posted to the client's GL by export or API
(24d). Today: none beyond reports and a reconciliation scene. Rule: no module
keeps a private total.

One audit trail. Who, what, when, from what, with the file hash, chained; the
same trail serves the inspection pack and the auditor room. Today: reports.audit
and the demo's audit actions. Rule: an action with no audit entry is a bug; the
ghost-employee and IBAN step-up controls read from it.

One export. Every list and report downloads as letterhead PDF, CSV and Excel
from the same data, with Hide amounts honoured. Today: client-side and real as
files (24c). Rule: no screen builds its own export.

## 12. Backlog of the owner's ideas (LEDGER 24g to 24k)

Read from LEDGER.md on claude/affectionate-carson-0qoxdu. Verdicts: build,
limited (smaller than asked), connector (needs an outside account), parked (SME
or field), na (not applicable under the section 2 test). Segment: * all, B bank,
I insurer, S SME. Gate: PDPL, LAW (labour law), MOHRE, CPL (counsel), CBUAE, REV
(needs review or research first), - none. 24g items 8, 18 and 19 are named by
number only in the ledger, and the owner's original numbered list is not on any
branch I could search, so other 24g titles are reconstructed from the rulings.
Law statements there are provisional until the intelligence-rules note is read.

|ID|Idea|Verdict|Seg|Gate|Depends on|
|---|---|---|---|---|---|
|G01|What-if, cited figures, flagged risks|build|*|LAW|rule packs|
|G02|Emiratisation tracker|build|*|MOHRE|rules read|
|G03|Renewal census pack|limited|I,S|PDPL|insurer link|
|G04|Policy against practice|limited|*|LAW,PDPL|records|
|G05|Residence-validity tracker|limited|*|PDPL|declared travel|
|G06|Gratuity liability ticker|build|*|LAW|engine, bank link|
|G07|WPS pre-flight|build|S|CBUAE|bank spec, profile|
|G08|Idea 8, not named in ledger|limited|?|REV|later|
|G09|Work from tasks and time|build|*|PDPL|tasks, time|
|G10|Salary advance request|limited|*|LAW|sign chain|
|G11|Delegation with rerouting|build|*|-|who-signs|
|G12|Concierge, then WhatsApp|limited|*|-|account|
|G13|Exit and equipment return|build|*|-|IT assets|
|G14|Shift swap guardrails|build|B,S|LAW|shifts|
|G15|Retention indicators|limited|*|PDPL|HR data|
|G16|Skills from certificates|build|*|PDPL|training|
|G17|Calendar cost of meetings|na|-|-|outside|
|G18|Idea 18, not named in ledger|build|?|REV|?|
|G19|Idea 19, not named in ledger|build|?|REV|?|
|G20|Exit follow-up survey|limited|*|PDPL|exit flow|
|H01|Org merge sandbox|build|*|LAW|engine|
|H02|Bus-factor tester|build|*|-|tasks, skills|
|H03|Dependant visa and allowances|build|*|REV|expiry feed|
|H04|One-to-one copilot|build|*|PDPL|goals, tasks|
|H05|Holiday and prayer clash check|build|*|-|UAE calendar|
|H06|Per-diem trip settler|build|*|-|doc reading|
|H07|Intercompany recharge|build|*|CPL|ledger, VAT|
|H08|Contractor misclassification|build|*|CPL|flags|
|H09|Hiring ROI, revenue per head|connector|*|-|GL or CRM|
|H10|Market salary radar|limited|*|REV|lawful data|
|H11|Salary and tenancy proof|limited|B|CBUAE,CPL|letters|
|H12|Remittance split|na|-|-|licensed party|
|H13|Desk and visa optimiser|limited|*|PDPL|declared days|
|H14|Exit IP protection|limited|*|PDPL|access review|
|H15|Reading personal email|na|-|PDPL|-|
|I01|Commission hold-back|build|B,I,S|LAW|CRM link|
|I02|Shadow-subscription finder|build|*|-|ledger|
|I03|Approval-latency heatmap|build|*|PDPL|audit|
|I04|Role-creep indicator|limited|*|PDPL|tasks|
|I05|PPE and uniform lifecycle|parked|S|-|assets|
|I06|Referral bounty|build|*|LAW|recruiting|
|I07|Emergency roll-call|build|*|PDPL|messages|
|I08|Dispute evidence binder|build|*|CPL|audit, docs|
|I09|Safety micro-trainings|parked|S|REV|translation|
|I10|Law-change handbook watch|limited|*|CPL|sources|
|I11|Heat midday-break evidence|parked|S|MOHRE|text|
|I12|Payroll cash-flow forecast|connector|*|-|bank balance|
|I13|Card auto-freeze|connector|*|-|issuer API|
|I14|Geofenced field clock-in|parked|S|PDPL|consent|
|I15|Meeting cost, focus|na|-|-|outside|
|J01|Site credential passport|parked|S|-|expiry feed|
|J02|Ghost-employee detector|build|B,I|PDPL|audit|
|J03|Step-up for IBAN change|build|B,I|-|backend|
|J04|Compensation slider|limited|*|LAW,CPL|sign chain|
|J05|Tax disallowed-expense flags|limited|*|REV|ledger|
|J06|Equity and profit-share view|limited|*|-|ledger|
|J07|Fines and Salik reconciler|build|*|LAW|fleet|
|J08|Housing and bed spaces|parked|S|-|assets|
|J09|Alumni and rehire list|limited|*|PDPL|consent|
|J10|Absence shield|build|*|-|tasks|
|J11|Sales quota balancer|na|-|-|outside|
|J12|Transcripts into reviews|na|-|PDPL|-|
|J13|Communication profiling|na|-|PDPL|-|
|J14|Bot logging in to portals|na|-|-|PRO terms|
|K01|Recruitment agency tracker|build|*|-|recruiting|
|K02|Outsourced vendor SLA check|parked|S|-|QR|
|K03|Fuel and upkeep anomalies|limited|*|-|fleet|
|K04|Decision post-mortem log|build|*|-|items|
|K05|New-hire relocation timeline|build|*|-|tasks, PRO|
|K06|Career lattice and gratuity|limited|*|CPL|engine|
|K07|Investor and board data room|build|B,I|PDPL|docs, audit|
|K08|ESG workforce report|limited|*|-|HR data|
|K09|Whistleblower channel|limited|B,I|PDPL,CPL|backend, review|
|K10|Knowledge capture at exit|limited|*|PDPL|consent|
|K11|Temp-worker dispatch|na|-|MOHRE|outside, 24l|
|K12|Building systems, energy|na|-|-|outside|
|K13|Duplicate-work radar|na|-|-|outside|
|K14|Wearable health trends|na|-|PDPL|-|
|K15|Bias-by-outcome model|na|-|PDPL|-|

Count: 79 ideas: build 33, connector 3, limited 23, na 13, parked 7.

Insurer priorities from 24l that the map already carries: commission clawback
(AGT04), fraud controls (REG09, J02, J03, I08), data room (K07), regulated-role
register (REG01 to REG03, CLU01), training and acknowledgement log (REG04).

## 13. Open items and limits

- Frequencies, 250-person headcounts and the 'today' column are estimates from
  general knowledge of UAE offices, not measurements. Replace them with the
  first client's interviews. The scores were computed by a script that is not in
  the repo; the rows in section 5 are the input and sections 6 to 8 can be
  redone from them.
- Status is read from the registry, the role lists and the ledger. No job was
  walked in a browser for this map; D and d are claims about demo scenes, not
  evidence.
- Frequency is events, not minutes. A time-weighted version (minutes per event)
  would shrink chat and raise payroll and PRO work.
- Three roles (finance, PRO, compliance) have no seat, so their coverage reads
  0% by construction; that is a finding, not an error, and the first fix in
  track 1.
- Insurer regulation, ICP and GDRFA rules, the Resolution 340 text and
  e-signature sufficiency are unread or unresolved: UNVERIFIED.
- PRO share and quotation flow, fleet, bookkeeping and document reading are not
  merged on this branch; rows needing them are N.
