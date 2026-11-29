# Screens still English only (Arabic sweep list)

Date: 29 Nov 2026. LEDGER 24bz: Arabic is a visible option in the top
bar; a screen not yet translated stays English until the sweep reaches
it. Run the sweep after the UI upgrade, so text is translated once.

How the list was made. A `.tsx` file under `apps/web/src` (tests
excluded) is listed when it has visible English text (a text node, or
an `aria-label`, `title` or `placeholder`) and does not use
`useLocale`, `t("...")` or anything from `i18n/`. It is a
heuristic: a few files may be listed that only pass text through, and a
screen that translates some strings but not all is not listed. Count
on 29 Nov 2026: **297 files**.

Already translated (use `t()`): the shell, welcome, home, inbox, me,
absence, time off, pay run, reports, templates and the error texts
(`apps/web/src/i18n/ar`).

Rules for the sweep. Arabic text is marked as checked by the advisor
method and never as natively reviewed (24u). No machine translation is
claimed. Add the key to both `en/` and `ar/` (a parity test fails
otherwise). Use logical CSS properties so the screen mirrors in RTL
(`rtl-css.test.ts` checks this).

Regenerate the list: files without i18n use, filtered as above.


## asks

- asks/AskForm.tsx
- asks/AskRecord.tsx
- asks/Catalogue.tsx
- asks/parts.tsx

## autofix

- autofix/FixChip.tsx

## clock

- clock/ClockCard.tsx
- clock/ClockLog.tsx
- clock/ClockPage.tsx
- clock/MyAttendance.tsx
- clock/Sheets.tsx
- clock/useClock.tsx

## commissions

- commissions/CommissionsView.tsx
- commissions/Report.tsx
- commissions/StatementFix.tsx

## components/explain

- components/explain/Footnote.tsx

## demo

- demo/state.tsx

## desk

- desk/DeskRouter.tsx

## desk/concierge

- desk/concierge/Concierge.tsx

## desk/table

- desk/table/Table.tsx

## desk/trees

- desk/trees/Trees.tsx

## desk

- desk/ui.tsx

## docread

- docread/CostNote.tsx
- docread/DropDocument.tsx
- docread/List.tsx
- docread/PagePane.tsx
- docread/Review.tsx

## docs

- docs/Actions.tsx
- docs/Details.tsx
- docs/DocFinder.tsx
- docs/OpenDocument.tsx
- docs/Viewer.tsx

## fleet

- fleet/Checklist.tsx
- fleet/FineActions.tsx
- fleet/FleetFix.tsx
- fleet/FleetReport.tsx
- fleet/Lists.tsx
- fleet/Mine.tsx

## grid

- grid/EditableGrid.tsx
- grid/SheetPage.tsx

## home/board

- home/board/Board.tsx
- home/board/HomeBoard.tsx

## home/seat

- home/seat/SeatBoards.tsx

## intel/governance

- intel/governance/FraudPage.tsx
- intel/governance/GovernanceView.tsx
- intel/governance/ItemFix.tsx
- intel/governance/LatencyPage.tsx
- intel/governance/RoutingPage.tsx
- intel/governance/SettingsPage.tsx
- intel/governance/bits.tsx

## intel/ops

- intel/ops/BusFactorPage.tsx
- intel/ops/ClashPage.tsx
- intel/ops/ContractorsPage.tsx
- intel/ops/CreepPage.tsx
- intel/ops/Front.tsx
- intel/ops/HousingPage.tsx
- intel/ops/IntelView.tsx
- intel/ops/OneOnOnePage.tsx
- intel/ops/Overlays.tsx
- intel/ops/PpePage.tsx
- intel/ops/RampPage.tsx
- intel/ops/RollCallPage.tsx
- intel/ops/Settings.tsx
- intel/ops/SkillsPage.tsx
- intel/ops/ui.tsx

## intel/pay

- intel/pay/Hub.tsx
- intel/pay/IntelPayView.tsx
- intel/pay/Settings.tsx
- intel/pay/dependants/Dependants.tsx
- intel/pay/holdback/HoldBackLines.tsx
- intel/pay/holdback/Holdback.tsx
- intel/pay/lattice/Lattice.tsx
- intel/pay/liability/Liability.tsx
- intel/pay/recurring/Recurring.tsx
- intel/pay/slider/Slider.tsx
- intel/pay/travel/Travel.tsx
- intel/pay/wps/Wps.tsx

## intel/people

- intel/people/Alumni.tsx
- intel/people/Concerns.tsx
- intel/people/Decisions.tsx
- intel/people/Esg.tsx
- intel/people/Exit.tsx
- intel/people/Knowledge.tsx
- intel/people/Pulse.tsx
- intel/people/Report.tsx
- intel/people/Retention.tsx
- intel/people/Settings.tsx
- intel/people/Survey.tsx
- intel/people/VoiceNote.tsx
- intel/people/leaverTabs.tsx
- intel/people/parts.tsx

## intel/workforce

- intel/workforce/DraftBoard.tsx
- intel/workforce/Emiratisation.tsx
- intel/workforce/Nav.tsx
- intel/workforce/OrgMerge.tsx
- intel/workforce/PayEquity.tsx
- intel/workforce/Proposals.tsx
- intel/workforce/Settings.tsx
- intel/workforce/WhatIf.tsx
- intel/workforce/parts.tsx

## it

- it/Assets.tsx
- it/Equipment.tsx
- it/Fulfil.tsx
- it/ItAskForm.tsx
- it/ItRecord.tsx
- it/ItReport.tsx
- it/Queue.tsx
- it/Stock.tsx

## item

- item/Fix.tsx
- item/NextSteps.tsx

## labour

- labour/Report.tsx
- labour/Trades.tsx

## me

- me/MyAccess.tsx
- me/MyAsks.tsx
- me/MyCalendar.tsx
- me/MyChange.tsx
- me/MyCommission.tsx
- me/MyHelp.tsx
- me/Walkthrough.tsx

## me/policies

- me/policies/Answer.tsx

## messages

- messages/Announcement.tsx
- messages/Bubble.tsx
- messages/Composer.tsx
- messages/ConversationList.tsx
- messages/ItemThreads.tsx
- messages/Messages.tsx
- messages/NewMessage.tsx
- messages/Thread.tsx

## netchange

- netchange/SeeChanged.tsx

## okr

- okr/CheckInForm.tsx
- okr/CheckIns.tsx
- okr/Dashboard.tsx
- okr/Departments.tsx
- okr/ItemFix.tsx
- okr/KrPage.tsx
- okr/NewObjective.tsx
- okr/NotAvailable.tsx
- okr/ObjectivePage.tsx
- okr/Overview.tsx
- okr/Person.tsx
- okr/Report.tsx
- okr/Review.tsx
- okr/Tree.tsx
- okr/bits.tsx
- okr/parts.tsx

## ops

- ops/AttendanceToday.tsx
- ops/Mine.tsx
- ops/Schedules.tsx
- ops/TaskParts.tsx
- ops/TeamToday.tsx

## pay

- pay/Rules.tsx

## pay/variable

- pay/variable/Meters.tsx
- pay/variable/Statement.tsx
- pay/variable/bonus-parts.tsx
- pay/variable/rows.tsx

## payrun/flow

- payrun/flow/ChainList.tsx
- payrun/flow/rows.tsx

## people

- people/DateField.tsx

## people/appraisal

- people/appraisal/CalibrationTab.tsx
- people/appraisal/ManagerPanel.tsx
- people/appraisal/OutcomesTab.tsx
- people/appraisal/OverviewTab.tsx
- people/appraisal/ReportsTab.tsx
- people/appraisal/Result.tsx
- people/appraisal/Review.tsx
- people/appraisal/ReviewsTab.tsx
- people/appraisal/SelfForm.tsx
- people/appraisal/SetupTab.tsx
- people/appraisal/TrendChart.tsx
- people/appraisal/pieces.tsx

## people/esign

- people/esign/Esign.tsx
- people/esign/PaperRow.tsx
- people/esign/Sign.tsx
- people/esign/ToSignCard.tsx

## people/files

- people/files/Documents.tsx
- people/files/Signatures.tsx

## people/hiring

- people/hiring/Budget.tsx
- people/hiring/Meter.tsx
- people/hiring/RequestForm.tsx
- people/hiring/RequestList.tsx
- people/hiring/RequestRecord.tsx

## people/moves

- people/moves/Board.tsx
- people/moves/Checklist.tsx
- people/moves/Interviews.tsx
- people/moves/Joiners.tsx
- people/moves/Leavers.tsx
- people/moves/Letter.tsx
- people/moves/Missing.tsx
- people/moves/Offers.tsx
- people/moves/Requisitions.tsx
- people/moves/Settlement.tsx
- people/moves/Transfers.tsx

## people/papers

- people/papers/Calendar.tsx
- people/papers/Compliance.tsx
- people/papers/Letters.tsx
- people/papers/Outside.tsx
- people/papers/Pension.tsx
- people/papers/Requests.tsx
- people/papers/Visas.tsx
- people/papers/Warnings.tsx

## people/requests

- people/requests/Access.tsx
- people/requests/Changes.tsx
- people/requests/HelpDesk.tsx
- people/requests/Splits.tsx
- people/requests/Thread.tsx
- people/requests/ToSign.tsx
- people/requests/Travel.tsx
- people/requests/chain.tsx

## people/safety

- people/safety/Incidents.tsx
- people/safety/Insurance.tsx
- people/safety/Policies.tsx
- people/safety/Report.tsx

## people/team

- people/team/Grades.tsx
- people/team/Overview.tsx
- people/team/common.tsx

## prefs

- prefs/useDensity.tsx

## pro

- pro/CaseList.tsx
- pro/CaseRecord.tsx
- pro/SetupPro.tsx
- pro/ShareWithPro.tsx

## recon

- recon/ReconStep.tsx

## recruiting

- recruiting/Board.tsx
- recruiting/Reports.tsx

## recruiting/panels

- recruiting/panels/AddCandidate.tsx

## regulated-roles

- regulated-roles/RolesView.tsx

## reports

- reports/Guard.tsx

## reports/analysis

- reports/analysis/Analysis.tsx
- reports/analysis/Elements.tsx
- reports/analysis/Journal.tsx
- reports/analysis/index.tsx

## reports/ask

- reports/ask/AskBox.tsx

## reports/checks

- reports/checks/index.tsx

## reports/cost

- reports/cost/Employer.tsx
- reports/cost/Gratuity.tsx
- reports/cost/Liability.tsx
- reports/cost/index.tsx

## reports/dash

- reports/dash/TrendChart.tsx

## reports/inspection

- reports/inspection/Inspection.tsx
- reports/inspection/Pack.tsx
- reports/inspection/Remedies.tsx
- reports/inspection/Room.tsx
- reports/inspection/index.tsx

## reports/more

- reports/more/Board.tsx
- reports/more/Brief.tsx
- reports/more/It.tsx
- reports/more/LoansReport.tsx
- reports/more/index.tsx

## reports/planning

- reports/planning/CostBudget.tsx
- reports/planning/Forecast.tsx
- reports/planning/Workforce.tsx
- reports/planning/index.tsx

## reports/screens

- reports/screens/Leave.tsx
- reports/screens/Overtime.tsx
- reports/screens/Trend.tsx

## session

- session/SessionReminder.tsx

## setup/access

- setup/access/Connections.tsx
- setup/access/Data.tsx
- setup/access/Review.tsx
- setup/access/Rules.tsx
- setup/access/Users.tsx

## setup/erp

- setup/erp/Preview.tsx

## setup/migration

- setup/migration/Fields.tsx
- setup/migration/Parallel.tsx
- setup/migration/SetupMigration.tsx

## setup/privacy

- setup/privacy/Register.tsx
- setup/privacy/Requests.tsx
- setup/privacy/Run.tsx

## setup/signing

- setup/signing/Templates.tsx
- setup/signing/WhoSigns.tsx

## setup/structure

- setup/structure/Checklists.tsx
- setup/structure/Devices.tsx
- setup/structure/Exclusions.tsx
- setup/structure/Jobs.tsx
- setup/structure/Kpis.tsx
- setup/structure/Letters.tsx
- setup/structure/SignOff.tsx

## shell/actions

- shell/actions/ActionHost.tsx

## shifts

- shifts/BranchPay.tsx
- shifts/Coverage.tsx
- shifts/MyShifts.tsx
- shifts/OpenShifts.tsx
- shifts/Patterns.tsx
- shifts/PayParts.tsx
- shifts/Reports.tsx
- shifts/Roster.tsx
- shifts/RosterTools.tsx
- shifts/ShiftFix.tsx
- shifts/Suggestions.tsx
- shifts/parts.tsx

## time

- time/Against.tsx
- time/Overtime.tsx
- time/Punches.tsx
- time/Register.tsx
- time/Roster.tsx
- time/Today.tsx

## ui

- ui/GradeChip.tsx
- ui/RowLink.tsx

## ui/templates

- ui/templates/RowDecision.tsx
