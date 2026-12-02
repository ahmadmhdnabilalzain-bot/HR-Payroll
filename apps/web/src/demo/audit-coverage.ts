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
  "role": "The demo's persona switch (demo/state.tsx), not a sign-in: " +
    "no password and no session exist to record. Every later line " +
    "names who acted.",
  "sign-in": "The demo's sign-in screen (demo/state.tsx) picks a " +
    "person; there is no password or session to record.",
  "sign-out": "The demo's sign-out (demo/state.tsx) clears the pick; " +
    "nothing is kept.",
  "toggle-amounts": "A display choice, Hide amounts (demo/state.tsx); " +
    "no record changes.",
  "focus-issue": "View state in demo/state.tsx: which row to scroll to.",
  "sources": "View state in demo/state.tsx: whether the sources panel " +
    "is open.",
  "task-done": "A Home to-do ticked off (home/inbox/TaskList.tsx); the " +
    "action behind it (the sign-off, the document) writes its own line.",
  "task-undone": "A Home to-do ticked back on " +
    "(home/inbox/TaskList.tsx); the action behind it writes its own " +
    "line.",
  "notes-read": "The bell's read marks (home/inbox/Notifications.tsx) " +
    "belong to one person; they change no record.",
  "notes-unread": "The bell's read marks (home/inbox/Notifications.tsx) " +
    "belong to one person; they change no record.",
  "notes-clear": "The bell's clear (home/inbox/Notifications.tsx) " +
    "removes a notice from one person's bell; it changes no record.",
  "notes-restore": "Showing a cleared notice again " +
    "(home/inbox/Notifications.tsx) changes no record.",
  "audit-append": "The trail's own action (audit/module.ts): a line " +
    "about writing a line would never end.",
  "audit-check": "Checking the chain (demo/audit-state.ts) changes " +
    "nothing; the result is shown on the trail page.",
  "audit-tamper": "The demo of editing one entry (demo/audit-state.ts); " +
    "it is switched on to show the check failing, and is kept out of " +
    "the trail itself.",
  "clock-now": "A demo control in clock/ClockCard.tsx: the clock's " +
    "pretend time of day, not a record.",
  "clock-online": "A demo control in clock/ClockCard.tsx: whether the " +
    "device has a connection; the clock events it holds back write " +
    "their own lines (demo/clock-state.ts).",
  "sandbox-pick": "Picks a draft to test in the sandbox " +
    "(demo/sandbox-state.ts); saving or discarding it writes a line.",
  "docread-edit": "A correction to a reading before it becomes a " +
    "draft (docread/docread-state.ts); the line is written when the " +
    "draft is prepared and when it is signed off.",
  "docread-target": "Where a reading goes, before it becomes a draft " +
    "(docread/docread-state.ts); the line is written when the draft is " +
    "prepared.",
  "docread-reason": "A note on a reading before it becomes a draft " +
    "(docread/docread-state.ts); the line is written when the draft is " +
    "prepared.",
  "chat-start": "Private chats (demo/messages-state.ts) leave nothing " +
    "in the trail, not even who wrote to whom (privacy by design).",
  "chat-read": "Reading a chat (demo/messages-state.ts) is private and " +
    "changes no record.",
  "chat-vote": "A vote in a chat (demo/messages-state.ts) is private " +
    "and changes no record.",
  "hiring-draft-save": "A draft (demo/hiring-state.ts) is the person's " +
    "own until it is sent.",
  "hiring-draft-clear": "A draft (demo/hiring-state.ts) is the " +
    "person's own until it is sent.",
  "view-save": "A personal filter on the checks page " +
    "(demo/checks-state.ts), kept by one person; nothing else reads it.",
  "view-remove": "Removes a personal filter (demo/checks-state.ts); " +
    "nothing else reads it.",
  "key-revoke": "The Keys screen writes this line itself, with the " +
    "key name, where it dispatches (setup/access/Connections.tsx).",
  "key-restore": "The Keys screen writes this line itself, with the " +
    "key name, where it dispatches (setup/access/Connections.tsx).",
  "auditor-view": "The inspection room (setup/auditor/state.ts) keeps " +
    "its own view log, which HR reads; a trail line per page would " +
    "bury the real entries.",
  "eid-hide": "Hiding the number again (demo/eid-state.ts) shows " +
    "nothing; showing it is the line.",
};
