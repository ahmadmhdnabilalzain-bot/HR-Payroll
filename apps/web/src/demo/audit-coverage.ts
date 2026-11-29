import type { Action } from "./state";

/**
 * Which action types leave an audit line, and which are left out on
 * purpose. A test (tests/unit/audit-coverage.test.ts) walks every
 * action type the registry knows and fails if a type is in none of:
 * a module's own `audit()`, the list below, the lines in
 * audit-gaps.ts, or the exemptions here with a reason. Adding an
 * action means writing its line or writing why it has none.
 */

/** The types `auditFor` (audit-actions.ts) names in its own switch. */
export const LEGACY_AUDITED = {
  "iban": true, "unset-iban": true, "decide": true, "undecide": true,
  "time-decide": true, "request-leave": true, "withdraw-leave": true,
  "restore-leave": true, "esign": true, "req-new": true,
  "req-chain-step": true, "req-chain-undo": true, "req-new-undo": true,
  "ask-new": true, "ask-mark": true, "ask-unmark": true, "ask-print": true,
  "signing-edit": true, "signing-undo": true, "template-save": true,
  "template-undo": true, "policy-ack": true, "policy-unack": true,
  "task-assign": true, "task-unassign": true, "task-mark-done": true,
  "task-reopen": true, "task-comment": true, "swap-ask": true,
  "swap-ask-undo": true, "swap-undecide": true, "swap-decide": true,
  "chat-send": true, "chat-ack": true, "rule-edit": true, "rule-undo": true,
  "connect-edit": true, "access-signoff": true, "access-unsign": true,
  "salary-hold": true, "salary-release": true, "plan-signoff": true,
  "bonus-new": true, "bonus-remove": true, "bonus-send": true,
  "bonus-unsend": true, "bonus-decide": true, "bonus-undecide": true,
  "commission-prepare": true, "commission-unprepare": true,
  "commission-decide": true, "commission-undecide": true, "check-mark": true,
  "check-unmark": true, "sandbox-save": true, "sandbox-unsave": true,
  "sandbox-discard": true, "sandbox-restore": true, "ref-mark": true,
  "ref-unmark": true, "hiring-raise": true, "hiring-raise-undo": true,
  "hiring-step": true, "hiring-step-undo": true, "hiring-message": true,
  "hiring-message-undo": true, "hiring-edit": true, "hiring-edit-undo": true,
  "budget-ask": true, "budget-ask-undo": true, "budget-decide": true,
  "budget-undecide": true,
} satisfies Partial<Record<Action["type"], true>>;

/**
 * Left out on purpose, each with the reason. An undo is not exempt: it
 * writes its own line like the action it takes back.
 */
export const AUDIT_EXEMPT: Readonly<Record<string, string>> = {
  "role": "The demo's persona switch, not a sign-in: no password and " +
    "no session exist to record. Every later line names who acted.",
  "sign-in": "The demo's sign-in screen picks a person; there is no " +
    "password or session to record.",
  "sign-out": "The demo's sign-out clears the pick; nothing is kept.",
  "toggle-amounts": "A display choice (Hide amounts); no record " +
    "changes.",
  "focus-issue": "View state: which row to scroll to.",
  "sources": "View state: whether the sources panel is open.",
  "task-done": "A Home to-do ticked off; the action behind it (the " +
    "sign-off, the document) writes its own line.",
  "task-undone": "A Home to-do ticked back on; the action behind it " +
    "writes its own line.",
  "notes-read": "The bell's read marks belong to one person; they " +
    "change no record.",
  "notes-unread": "The bell's read marks belong to one person; they " +
    "change no record.",
  "audit-append": "The trail's own action: a line about writing a " +
    "line would never end.",
  "audit-check": "Checking the chain changes nothing; the result is " +
    "shown on the trail page.",
  "audit-tamper": "The demo of editing one entry; it is switched on " +
    "to show the check failing, and is kept out of the trail itself.",
  "clock-now": "A demo control: the clock's pretend time of day, not " +
    "a record.",
  "clock-online": "A demo control: whether the device has a " +
    "connection; the clock events it holds back write their own lines.",
  "sandbox-pick": "Picks a draft to test in the sandbox; saving or " +
    "discarding it writes a line.",
  "docread-edit": "A correction to a reading before it becomes a " +
    "draft; the line is written when the draft is prepared and when " +
    "it is signed off.",
  "docread-target": "Where a reading goes, before it becomes a " +
    "draft; the line is written when the draft is prepared.",
  "docread-reason": "A note on a reading before it becomes a draft; " +
    "the line is written when the draft is prepared.",
  "chat-start": "Private chats leave nothing in the trail, not even " +
    "who wrote to whom (privacy by design).",
  "chat-read": "Reading a chat is private and changes no record.",
  "chat-vote": "A vote in a chat is private and changes no record.",
  "hiring-draft-save": "A draft is the person's own until it is sent.",
  "hiring-draft-clear": "A draft is the person's own until it is sent.",
  "view-save": "A personal filter on the checks page, kept by one " +
    "person; nothing else reads it.",
  "view-remove": "Removes a personal filter; nothing else reads it.",
  "key-revoke": "The Keys screen writes this line itself, with the " +
    "key name, where it dispatches (setup/access/Connections.tsx).",
  "key-restore": "The Keys screen writes this line itself, with the " +
    "key name, where it dispatches (setup/access/Connections.tsx).",
  "auditor-view": "The inspection room keeps its own view log, which " +
    "HR reads; a trail line per page would bury the real entries.",
  "eid-hide": "Hiding the number again shows nothing; showing it is " +
    "the line.",
};
