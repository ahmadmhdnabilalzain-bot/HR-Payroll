import type { EnNamespace } from "../types";

/** Work-from-home desktop agent: consent, indicator, pause, retention
 * and the evidence per day (docs/specs/2026-11-30-wfh-agent-protocol). */
export const wfh = {
  myTitle: "Work-from-home agent",
  myLede: "With your agreement, an agent on your computer counts active " +
    "and idle minutes while you are clocked in for remote work. You see " +
    "everything it sends.",
  peopleTitle: "Work-from-home agent: who has agreed",
  peopleLede: "Each person decides for themselves. HR sees daily totals " +
    "only, never the hour by hour detail.",
  neverTitle: "Never captured, with no switch",
  neverText: "No screenshots or screen video. No keystrokes. No page " +
    "contents. No window titles. No web addresses. No camera or " +
    "microphone.",
  collectsTitle: "What the agent counts",
  collectsText: "One yes or no per minute: active or idle. Only while you " +
    "are clocked in for remote work and not paused. App categories are " +
    "not collected by the demo agent.",
  consentTitle: "Your agreement",
  consentText: "I agree that the work-from-home agent counts my active " +
    "and idle minutes while I am clocked in for remote work, as set out " +
    "above. I can pause it at any time and withdraw this agreement at " +
    "any time. Notice version {version}.",
  consentNone: "You have not decided yet. Nothing is counted until you " +
    "agree.",
  consentGranted: "You agreed on {date}.",
  consentDeclined: "You declined on {date}. Nothing is counted.",
  consentWithdrawn: "You withdrew on {date}. Nothing is counted.",
  agree: "Agree to the notice",
  decline: "Decline",
  withdraw: "Withdraw agreement",
  withdrawArchive: "Withdraw and archive my samples",
  withdrawNote: "Archived samples leave use and are kept in the archive; " +
    "nothing is deleted.",
  demoLabel: "Demo agent",
  demoNote: "This is a demo agent in the browser. It sends simulated " +
    "minutes, the same way a real agent would, so you can see the " +
    "evidence. A real agent is installed on the computer.",
  start: "Start demo agent",
  stop: "Stop demo agent",
  send: "Send next batch",
  history: "Fill simulated history",
  historyNote: "Adds the five working days before today as if you had " +
    "agreed then. A real agent sends nothing from before you agree.",
  needConsent: "Agree first to start the agent.",
  refused: "The agent stopped: {reason}",
  dayDone: "Today's record is closed at {time}.",
  stateRunning: "Running",
  statePaused: "Paused",
  stateOff: "Off",
  indicatorRunning: "Demo agent on: counting active minutes only",
  indicatorPaused: "Demo agent paused: nothing is counted",
  pause: "Pause",
  resume: "Resume",
  pauseTitle: "Pause the agent",
  pauseReason: "Reason",
  pauseConfirm: "Pause now",
  reasonBreak: "Break",
  reasonPersonal: "Personal time",
  reasonAppointment: "Appointment",
  reasonOther: "Other",
  cancel: "Cancel",
  cursor: "Demo clock {time}. Batches sent today: {count}.",
  retentionTitle: "How long samples are kept",
  retentionText: "Samples older than {days} days leave use and move to " +
    "the archive. Product default {default} days; the company sets " +
    "its own.",
  retentionLabel: "Keep samples for (days)",
  retentionPreview: "With {days} days, stored days before {from} would " +
    "move to the archive: {count}. Nothing is deleted.",
  retentionNone: "With {days} days, nothing stored would move.",
  retentionSave: "Save and archive",
  retentionBad: "Enter a whole number of days from 1 to 3650.",
  evidenceTitle: "Evidence per day",
  evidenceEmpty: "No samples yet. Nothing is stored until the agent runs.",
  colDate: "Day",
  colActive: "Active",
  colIdle: "Idle",
  colPaused: "Paused",
  colClock: "Against the clock",
  colFlags: "For review",
  colSource: "Data source",
  minutes: "{count} min",
  clockMatch: "Matches {clocked} min clocked",
  clockDiffer: "{gap} min unaccounted of {clocked} min clocked",
  flagNone: "None",
  flagNoClockOut: "Departure not logged: stopped at the bound",
  flagHoursDiffer: "Tracked and clocked differ",
  flagMostlyIdle: "More idle than active",
  flagLongPause: "Paused over an hour",
  flagsNote: "Flags are for a person to review. They never change pay.",
  why: "How this is worked out",
  explainTitle: "Work-from-home minutes",
  explainSummary: "Each minute the agent sent is active or idle; paused " +
    "minutes are not captured. The clock check compares them with the " +
    "clocked time.",
  hourLine: "{hour}:00, {active} of {total} min active",
  explainActive: "Active minutes sent",
  explainIdle: "Idle minutes sent",
  explainPaused: "Paused minutes (nothing captured)",
  explainClocked: "Clocked minutes",
  explainGap: "Unaccounted minutes",
  explainFrom: "Demo agent batches",
  explainFromClock: "Remote attendance record",
  explainRule: "Clocked and tracked may differ by up to 15 minutes " +
    "before a flag. A product setting, not law.",
  explainNot: "No pay is worked out from these minutes.",
  explainScope: "Work-from-home evidence, demo",
  colPerson: "Person",
  colDecision: "Decision",
  colDays: "Days stored",
  decisionGranted: "Agreed",
  decisionDeclined: "Declined",
  decisionWithdrawn: "Withdrew",
  peopleEmpty: "No one has decided yet. Each person agrees on their own " +
    "work-from-home agent page.",
  personTitle: "{name}: daily totals",
  personNote: "Totals only. The hour by hour detail is the person's own.",
  back: "Who has agreed",
  outside: "This page is not open to your role.",
} as const satisfies EnNamespace;

declare module "../types" {
  interface EnCatalogParts { wfh: typeof wfh }
}
