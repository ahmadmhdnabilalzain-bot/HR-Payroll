import type { EnNamespace } from "../types";
import { gapErrors } from "./errors-gaps";
import { helpdeskErrors } from "./errors-helpdesk";
import { task33Errors } from "./errors-task33";
import { timeErrors } from "./errors-time";
import { payCorrectionErrors } from "./errors-pay-correction";
import { otherPayErrors } from "./errors-other-pay";

/** One message per API error code, plus client-only codes. */
export const errors = {
  generic: "Something went wrong. Try again.",
  NETWORK: "Could not reach the server. Check your connection and try " +
    "again.",
  CONTRACT_MISMATCH: "The server sent data this app does not understand. " +
    "Report this with the reference below.",
  VALIDATION_FAILED: "Some of the details are not valid. Check the " +
    "highlighted fields.",
  COMPANY_HEADER_REQUIRED: "Choose a company first.",
  IDEMPOTENCY_KEY_REQUIRED: "The request was incomplete. Try again.",
  INVITE_INVALID: "This invite link is not valid.",
  MFA_CODE_INVALID: "The authenticator code is not correct.",
  UNAUTHENTICATED: "Your session has ended. Sign in again.",
  INVALID_CREDENTIALS: "Email, password or code is not correct",
  FORBIDDEN: "Your role cannot do this.",
  TENANT_FORBIDDEN: "You are not a member of this company.",
  MFA_REQUIRED: "Sign in again with your authenticator code to continue.",
  MFA_RECENT_REQUIRED: "Enter a new authenticator code to continue.",
  MFA_ENROLMENT_REQUIRED: "Add an authenticator app to your account " +
    "first.",
  SOD_VIOLATION: "You cannot sign off something you created. Another " +
    "person must sign it off.",
  MFA_RESET_NOT_ALLOWED: "The authenticator for this account cannot be " +
    "reset here. The person can use a recovery code instead.",
  PAYMENT_NO_FILE: "This run has no usable file to send yet.",
  PAYMENT_ALREADY_SENT: "This run's file has already been sent.",
  PAYMENT_FILE_MISMATCH: "The file's count or total differs from the run " +
    "it was made for.",
  PAYMENT_NOT_SENT: "This run's file has not been sent yet.",
  FILE_ALREADY_ISSUED: "This run's file was issued already. A second " +
    "file is not issued.",
  FILE_LIFE_RULE: "This step is not due for the run's file now.",
  PASSWORD_REJECTED: "Choose a different password. It must be at least " +
    "12 characters, not a common password, and not based on your name " +
    "or email.",
  RESET_TOKEN_INVALID: "This reset link is not valid or has expired. " +
    "Ask for a new one.",
  KEY_FIELD_NOT_ALLOWED: "An integration key cannot change this field. A " +
    "person must change it.",
  NOT_FOUND: "This item was not found. It may have been removed.",
  EMAIL_TAKEN: "This email already has an account.",
  ALREADY_MEMBER: "This person is already a member of the company.",
  MFA_ALREADY_ENROLLED: "An authenticator app is already added.",
  MFA_NOT_STARTED: "Start adding an authenticator app first.",
  EMPLOYEE_NUMBER_TAKEN: "Another employee already has this number.",
  LEAVE_OVERLAP: "These dates overlap another request for this person.",
  LEAVE_NOT_PENDING: "This request was already decided.",
  LEAVE_NOT_CANCELLABLE: "This request can no longer be cancelled.",
  ALREADY_CLOCKED_IN: "Attendance is already logged.",
  NOT_CLOCKED_IN: "Attendance is not logged.",
  IDEMPOTENCY_KEY_REUSED: "This form was already sent with other " +
    "details. Start the pay run again.",
  RUN_EXISTS_FOR_PERIOD: "A pay run already exists for this month.",
  RUN_NOT_DRAFT: "This pay run is no longer a draft.",
  RUN_NOT_APPROVED: "Sign off the pay run before preparing its " +
    "{salaryFile}.",
  INVITE_USED: "This invite was already used.",
  INVITE_EXPIRED: "This invite has expired. Ask for a new one.",
  BASIC_COMPONENT_REQUIRED: "A basic salary component is required.",
  DUPLICATE_COMPONENT: "A salary component appears twice.",
  LEAVE_CROSSES_YEAR: "A request cannot cross into the next year. Split " +
    "it in two.",
  INSUFFICIENT_BALANCE: "Not enough leave balance for these dates.",
  NO_EMPLOYEE_LINK: "Your account is not linked to an employee.",
  PAY_RUN_PROBLEMS: "Some employees need more details before the pay " +
    "run can be created.",
  EMPLOYEE_NOT_IN_PERIOD: "This person is not employed in this month.",
  ENTERED_AMOUNTS_REQUIRED: "Enter this month's amounts for this person.",
  SETTLEMENT_INPUT_REQUIRED: "Enter the leaver's details.",
  COMPANY_WPS_SETTINGS_MISSING: "Add the company's WPS employer id and " +
    "bank routing code first.",
  COMPANY_SALARY_FILE_SETTINGS_MISSING: "Add the company's employer id " +
    "and bank routing code first.",
  EMPLOYEE_BANK_MISSING: "Some employees have no bank details.",
  SIF_GENERATION_FAILED: "The {salaryFile} could not be prepared.",
  ENGINE_REFUSED: "This case is not modelled yet, so nothing was " +
    "calculated.",
  ACCOUNT_LOCKED: "This account is locked after too many attempts. Try " +
    "again later.",
  INTERNAL: "The server had a problem. Try again.",
  INVITE_NOT_FOUND: "This invite was not found. Ask for a new one.",
  LAST_OWNER: "The company needs at least one owner. Make someone else " +
    "an owner first.",
  RUN_INPUTS_CHANGED: "Salaries or unpaid leave changed since this " +
    "draft was made. Void it and create the pay run again.",
  SALARY_MISSING: "This person has no salary set.",
  PAYLOAD_TOO_LARGE: "The request was too large.",
  EMPLOYEE_ALREADY_LINKED: "This person is already linked to a user " +
    "account.",
  MANAGER_CYCLE: "A person cannot report to someone who reports to them.",
  EMPLOYEE_DATA_UNREADABLE: "Some saved employee data could not be " +
    "read. Ask support to check it.",
  RUN_EMPTY: "This pay run has no employees. Add people first.",
  // Plan 6: approvals, receipts and expense claims.
  RECEIPT_BASE64_INVALID: "The receipt file could not be read. Try " +
    "uploading it again.",
  NOT_AN_APPROVER: "You are not the person who signs off this step.",
  APPROVER_NEEDED_LATER: "You are needed for a later step, so someone " +
    "else must sign off this one.",
  APPROVAL_NOT_PENDING: "This sign-off is already closed.",
  APPROVAL_STEP_CHANGED: "This sign-off moved on meanwhile. Refresh and " +
    "check it again.",
  CHAIN_VERSION_CONFLICT: "Someone else changed the sign-off chain. " +
    "Refresh and try again.",
  CATEGORY_CODE_TAKEN: "An expense category already uses this code.",
  POLICY_VERSION_CONFLICT: "Someone else changed the expense policy. " +
    "Refresh and try again.",
  CLAIM_NOT_EDITABLE: "This claim can no longer be changed.",
  CLAIM_NOT_CANCELLABLE: "This claim can no longer be cancelled.",
  RECEIPT_TOO_LARGE: "The receipt is larger than 5 MB.",
  RECEIPT_TYPE_NOT_ALLOWED: "Receipts must be JPEG, PNG or PDF files.",
  NO_ELIGIBLE_APPROVER: "Nobody else can sign this off. Add another " +
    "owner, HR user or person who signs off first.",
  GRANT_REQUIRED: "You need a finance grant for this entity to do " +
    "that.",
  OWNER_REQUIRED: "Only an owner can do that.",
  SOD_REFUSED: "The person who prepared this cannot sign it off.",
  JOURNAL_NOT_FOUND: "That journal was not found.",
  DRAFT_NOT_FOUND: "That draft was not found.",
  CLOSE_REQUEST_NOT_FOUND: "That close request was not found.",
  RULE_NOT_FOUND: "That posting rule was not found.",
  NOT_SIGNED_OFF: "This has not been signed off yet.",
  NOTHING_TO_SIGN_OFF: "There is nothing waiting to be signed off.",
  PERIOD_MOVE: "That period change is not allowed from its current " +
    "state.",
  CLOSE_BLOCKED: "This period still has open items, so it cannot be " +
    "closed yet. Open the close checklist to see them.",
  PAYROLL_ENTITY_AMBIGUOUS: "This company has more than one active " +
    "ledger entity, so the pay entry has no single place to post. Choose " +
    "one entity for pay first.",
  PERIOD_CLOSED: "That period is closed.",
  PERIOD_SOFT_CLOSED: "That period is soft closed. A signed-off " +
    "exception is needed to post to it.",
  NO_OPEN_PERIOD: "There is no open period to post to.",
  DRAFT_NOT_WAITING: "This draft is not waiting for a decision.",
  DRAFT_NOT_SIGNED_OFF: "This draft has not been signed off.",
  CLOSE_NOT_WAITING: "This close request is not waiting for a decision.",
  RULE_NOT_WAITING: "This rule is not waiting for a decision.",
  POSTING_WORKER_MISSING: "No posting worker has been pinned for this " +
    "company.",
  ALREADY_REVERSED: "This journal has already been reversed.",
  REVERSAL_OF_REVERSAL: "A reversal cannot itself be reversed.",
  ENTITY_MISMATCH: "That does not belong to this entity.",
  ACCOUNT_NOT_OPEN: "That account is not open for posting.",
  RULE_DRY_RUN_FAILED: "The trial run of this rule did not pass. Check " +
    "the rule and try again.",
  RULE_SHAPE: "The posting rule is not in a valid shape.",
  INVALID_PERIOD: "That period is not valid.",
  REASON_REQUIRED: "A reason is needed.",
  CHAIN_LOCKED: "This sign-off chain is fixed and cannot be changed " +
    "here.",
  CHAIN_INVALID: "The sign-off chain is not valid. Check the tiers and " +
    "people who sign off.",
  RECEIPT_TYPE_MISMATCH: "The file type does not match its contents.",
  POLICY_INVALID: "The expense policy is not valid. Check the marked " +
    "rows.",
  CANCEL_NOTE_REQUIRED: "Add a note to cancel a signed-off claim.",
  CLAIM_PROBLEMS: "The claim has problems. Fix the marked items.",
  RECEIPT_QUOTA_EXCEEDED: "Too many receipts uploaded today. Try again " +
    "tomorrow or ask HR to raise the limit.",
  EXCLUDED_CLAIM_INVALID: "Only signed-off claims waiting for payment can " +
    "be left out of a run.",
  ...timeErrors,
  ...payCorrectionErrors,
  ...otherPayErrors,
  ...gapErrors,
  ...task33Errors,
  ...helpdeskErrors,
  // Plan 8 (hiring, onboarding, tasks, exits, goals).
  TASK_TRANSITION: "This task cannot move to that status.",
  REQUISITION_NOT_OPEN: "This position is not open.",
  CANDIDATE_EXISTS: "A candidate with this email already exists.",
  APPLICATION_EXISTS: "This candidate already applied here.",
  APPLICATION_CLOSED: "This application is closed.",
  SCORECARD_EXISTS: "You already sent a scorecard for this.",
  APPLICATION_NOT_AT_OFFER: "Move the application to the offer stage.",
  OFFER_EXISTS: "This application already has a live offer.",
  OFFER_NOT_APPROVED: "The offer is not signed off yet.",
  OFFER_EXPIRED: "The offer expired before this response date.",
  OFFER_NOT_WITHDRAWABLE: "This offer can no longer be withdrawn.",
  OFFER_NOT_ACCEPTED: "Only an accepted offer can become a hire.",
  EXIT_EXISTS: "This person already has an open exit.",
  EXIT_NOT_APPROVED: "Sign off the exit first.",
  EXIT_NOT_OPEN: "This exit is no longer open.",
  EXIT_ACCESS_REVOKED: "Access was revoked; the exit stays.",
  SETTLEMENT_REQUIRED: "Compute the final settlement first.",
  EXIT_BEFORE_LAST_DAY: "Close the exit from the last working day.",
  CLEARANCE_OPEN: "Some clearance tasks are still open.",
  ACCESS_NOT_REVOKED: "Revoke the person's access first.",
  GOAL_CLOSED: "This goal is closed.",
  SETTLEMENT_STALE: "The salary changed; compute the settlement again.",
  ASSIGNEE_NOT_MEMBER: "The assignee is not a member here.",
  INTERVIEW_TIMES: "The interview must end after it starts.",
  INTERVIEWER_ROLE: "Interviewers must be owners, HR or managers.",
  EMPLOYMENT_TERMS_REQUIRED: "Set the employment terms first.",
  SALARY_REQUIRED: "Set a basic salary first.",
  // Plan 13 (channels and integrations).
  SETTINGS_VERSION_CONFLICT:
    "Someone changed these settings. Reload and try again.",
  CHANNEL_NOT_CONFIGURED: "This channel is not set up yet.",
  RATE_LIMITED: "Too many requests. Wait a moment and try again.",
  INBOUND_PAYLOAD_INVALID: "The incoming message was refused.",
  SSO_NOT_CONFIGURED: "Single sign-on is not set up.",
  CHANNEL_DISABLED: "Your company has turned this channel off.",
  VERIFY_CODE_INVALID: "The code is not correct.",
  VERIFY_CODE_EXPIRED: "The code expired. Ask for a new one.",
  OPT_IN_NOT_PENDING: "There is no code waiting. Start again.",
  HOOK_NOT_CONFIGURED: "This connection is not set up.",
  HOOK_SIGNATURE_INVALID: "The message signature is not valid.",
  INBOUND_REFUSED: "This mailbox refused the message.",
  INBOUND_NOT_PENDING: "This item was already handled.",
  INBOUND_ATTACHMENT_NOT_KEPT: "This attachment was not kept.",
  FEED_LIMIT: "You have the most calendar feeds allowed.",
  SSO_STATE_INVALID: "The sign-in link expired. Start again.",
  SSO_FAILED: "Sign-in with that account failed.",
  SSO_NOT_LINKED: "That account is not linked to a user here.",
  SSO_IDENTITY_IN_USE: "That account is already linked to another user.",
  SSO_REQUIRED: "Your company requires single sign-on.",
  SSO_IDENTITY_NOT_ALLOWED:
    "Your company accepts only its own work accounts here.",
  SSO_DOMAIN_NOT_VERIFIED:
    "The DNS record for this domain was not found yet. Try again later.",
  SSO_DOMAIN_CLAIMED: "Another company has already verified this domain.",
  LAST_SIGN_IN_METHOD: "Keep at least one way to sign in.",
  INVITE_EMAIL_MISMATCH: "That account's email does not match the invite.",
  WEBHOOK_URL_NOT_ALLOWED: "That address is not allowed for webhooks.",
  WEBHOOK_ENDPOINT_LIMIT: "You have the most webhook endpoints allowed.",
  WEBHOOK_PAUSED: "This webhook endpoint is paused.",
  API_KEY_ROUTE_NOT_ALLOWED: "An API key cannot be used here.",
  SCOPE_MISSING: "This API key lacks the needed permission.",
  API_KEY_REVOKED: "This API key was revoked.",
  // Plan 7: files, documents, library, letters, Emiratisation.
  FILE_EMPTY: "The file is empty.",
  FILE_BASE64_INVALID: "The file could not be read. Upload it again.",
  SALARY_LETTER_NEEDS_HR: "Only an owner or HR can issue letters that " +
    "show a salary.",
  FILE_NOT_AVAILABLE: "This file is already used or was uploaded by " +
    "someone else. Upload it again.",
  DOCUMENT_SLOT_EXISTS: "This employee already has a document of this " +
    "type. Add a new version instead.",
  VERSION_NOT_CURRENT: "A newer version exists. Open the latest one.",
  VERSION_NOT_DRAFT: "Only a draft version can be published.",
  TEMPLATE_NOT_PUBLISHED: "This template has no published version yet.",
  FILE_TOO_LARGE: "The file is larger than 10 MB.",
  FILE_TYPE_NOT_ALLOWED: "Only PDF, PNG and JPEG files can be uploaded.",
  FILE_REJECTED_SCAN: "This file was refused and was not stored.",
  FILE_SCAN_UNAVAILABLE: "The file could not be checked. Try again " +
    "later.",
  MALFORMED_PLACEHOLDER: "A placeholder in the template is not written " +
    "correctly.",
  UNKNOWN_MERGE_FIELD: "The template uses a field that does not exist.",
  MERGE_VALUE_MISSING: "Some details the letter needs are missing.",
  ARABIC_NOT_REVIEWED: "This Arabic version needs a native review before " +
    "it can be issued.",
  NOT_ARABIC_TEMPLATE: "Native review applies to Arabic templates only.",
  EMPLOYEE_REQUIRED: "Choose an employee for this letter.",
  OVERRIDE_NOT_ALLOWED: "This value cannot be changed here.",
  PDF_RENDERER_UNAVAILABLE: "Letters cannot be created right now. Try " +
    "again later.",
  PDF_RENDERER_BUSY: "Many letters are being prepared. Try again in a " +
    "few seconds.",
  ACK_NOT_REQUIRED: "This document does not ask for an acknowledgement.",
  FILE_QUOTA_EXCEEDED: "Today's upload limit is reached. Try again " +
    "tomorrow.",
  ACCOUNT_NOT_FOUND: "That account was not found.",
  REPORT_RANGE: "Choose a date range the report can cover.",
  SUPPLIER_NOT_FOUND: "That supplier was not found.",
  BILL_NOT_FOUND: "That bill was not found.",
  SUPPLIER_TRN_TAKEN: "Another supplier already uses that tax number.",
  MODULE_OFF: "That part of the product is not switched on here.",
  CRM_NO_SEAT: "Your seat does not open sales.",
  CRM_READ_ONLY: "Your seat can read sales records but not change them.",
  CRM_NOT_OWNER: "Only the owner of this record can change it.",
  CRM_MANAGER_ONLY: "Only a sales manager can do that.",
  CRM_SIGN_OWN: "You made this one, so another person signs it off.",
  CRM_SIGN_ROLE: "This quotation needs a different sign-off role.",
  CRM_NOT_FOUND: "That sales record was not found.",
  CRM_LEAD_CLOSED: "This lead is already closed.",
  CRM_OPP_CLOSED: "This opportunity is already won or lost.",
  CRM_QUOTE_STATE: "The quotation is not in a state that allows this.",
  CRM_STAGE_GATE: "Something the stage needs is missing.",
  CRM_STAGE_UNKNOWN: "That stage is not in the template.",
  CRM_LOST_REASON_REQUIRED: "Choose a lost reason.",
  CRM_UNKNOWN_CODE: "That choice is not in the template.",
  CRM_BAD_TEMPLATE: "The template does not pass its checks.",
  CRM_QUOTE_NEEDS_FILES: "Attach the required documents before sending.",
  CRM_TOTAL_TOO_LARGE: "The total is larger than the system allows.",
  BILL_NOT_DRAFT: "This bill is no longer a draft, so it cannot be " +
    "changed.",
  BANK_CHANGE_OPEN: "A payment detail change for this supplier is already " +
    "waiting.",
  DUPLICATE_NEEDS_REASON: "This looks like a bill already entered. Give " +
    "a reason to keep it.",
  BATCH_BILL_TAKEN: "A bill in this list is already in another payment " +
    "batch.",
  BATCH_BANK_CHANGED: "A supplier's payment details changed after this " +
    "batch was made. Rebuild it.",
  BANK_KIND_MISMATCH: "These account details do not match the kind " +
    "of account chosen.",
  BILL_HAS_ERRORS: "This bill has errors to fix before it can be booked.",
  BILL_UNCODED: "Every line needs an account before the bill can be " +
    "booked.",
  BILL_CURRENCY_NOT_BUILT: "Bills in that currency are not available " +
    "yet.",
  TAX_CODE_MISMATCH: "A line's tax code does not fit its treatment, or it " +
    "cannot be used on a purchase.",
  BILL_IN_PAYMENT_BATCH: "This bill is in a payment proposal. Decline the " +
    "proposal before reversing its entry.",
  BILL_ON_PAY_ACCOUNT: "A bill cannot be booked to a payroll account.",
  TAX_CODE_UNKNOWN: "That tax code is not known.",
  PRECEDING_BILL_INVALID: "The bill this one follows is not valid.",
  BATCH_BILL_NOT_BOOKED: "Only booked bills can go into a payment " +
    "batch.",
  BATCH_BANK_MISSING: "A supplier in this batch has no payment details.",
  XML_REFUSED: "The XML file could not be read.",
  READING_REFUSED: "The document could not be read. Enter the bill by " +
    "hand.",
  READING_SUPPLIER_UNKNOWN: "The supplier on this document is not on " +
    "your list yet.",
  MONTH_END_NOT_FOUND: "That month end was not found.",
  SCHEDULE_NOT_FOUND: "That schedule was not found.",
  MONTH_END_EXISTS: "This month already has a month end. Decline it " +
    "before preparing another.",
  MONTH_END_NOT_WAITING: "This month end is not waiting for a decision.",
  SCHEDULE_NOT_WAITING: "This schedule is not waiting for a decision.",
  DRY_RUN_STALE: "The figures changed since this month end was " +
    "prepared. Decline it and prepare it again.",
  MONTH_END_POSTING_FAILED: "A month-end journal could not be booked. " +
    "Nothing was booked.",
  MONTH_END_BLOCKED: "Something must be fixed before this month end can " +
    "go on.",
  MONTH_END_ENTITY_SCOPE: "The month end runs only when the company has " +
    "one active entity.",
  MONTH_END_LEAVE_TYPE: "More than one leave type is marked as annual " +
    "leave. Keep one.",
  PROVISION_NEGATIVE: "A provision balance is below zero, so the month " +
    "end stops.",
  SCHEDULE_SHAPE: "Check the schedule: it needs a class, an amount above " +
    "zero, a start month and one to 120 months.",

  PAYEE_IBAN_INVALID: "Some people on this run have an account number " +
    "that fails its check. Correct them, then void this draft and make " +
    "the run again.",
  CHAIN_SIGN_OFF_REQUIRED: "This run is signed off step by step. Use the " +
    "next sign-off step instead.",
  CORRECTION_NOTHING_TO_FIX: "There is nothing to correct: no one on this " +
    "run is blocked and has a new valid account.",
  CORRECTION_FILE_ISSUED: "A usable file exists for this run, so its " +
    "accounts cannot be corrected. The run is not recalled: a change now " +
    "is a rectification, or an adjustment in next month's payroll.",
  RUN_PEOPLE_NOT_COMPUTED: "Some people on this run could not be " +
    "computed. Void the draft, fix their inputs and make the run again.",
  RUN_ABSENCE_UNDECIDED: "Some absence days have no decision yet. Decide " +
    "each one, then void the draft and make the run again.",
  LEDGER_ENTITY_REQUIRED: "Pay posts to one active ledger entity, and " +
    "this company has several. Leave one active, then sign off again.",
  FILE_HELD_PAYEES: "Some people have no payment account, so no file is " +
    "made. Resolve their accounts first, or change the no-account policy.",
  FILE_SECOND_PERSON_REQUIRED: "A second person, not the one who " +
    "prepared the run, must make this file.",
  RUN_PERIOD_FUTURE: "A month after the current month cannot be paid yet.",
  RUN_PERIOD_OUT_OF_ORDER: "A later month is already signed off. Confirm " +
    "that you mean an earlier month to make this run.",
  CORRECTION_PENDING: "A correction for this run is waiting for a " +
    "second person.",
  CORRECTION_INPUTS_CHANGED: "The stored account changed after this " +
    "correction was asked for. Decline it and ask again.",
  CORRECTION_NOT_OPEN: "This correction has been decided already.",
  FILE_SUPERSEDED: "A later file replaced this one. Open the run's " +
    "current file.",
  MONITOR_REPORT_HAS_DATA: "This error report still carries personal " +
    "data, so it was not stored.",
  MONITOR_RULES_INVALID: "These alert rules are not valid. Check each " +
    "rule.",
  MONITOR_RULES_CHANGED: "The alert rules changed since you opened " +
    "them. Reload and try again.",
  WARNING_NOT_BOOKED: "This notice is no longer waiting for a decision.",
  WARNING_NOT_ISSUED: "This step needs a letter that is held in the file.",
  WARNING_STATEMENT_REQUIRED: "Record the person's statement before " +
    "holding the letter.",
  WARNING_EVIDENCE_USED: "One of these dates is already part of an " +
    "earlier notice for this person.",
  WARNING_GRIEVANCE_EXISTS: "A grievance was already filed against " +
    "this letter.",
  WARNING_GRIEVANCE_NOT_OPEN: "There is no grievance waiting for an " +
    "answer.",
  WARNING_SETTINGS_CHANGED: "The warning rules changed since you " +
    "opened them. Reload and try again.",
  WARNING_NO_SUGGESTION: "The rules do not suggest a letter for this " +
    "person now.",
  WARNING_SANCTION_OVER_LIMIT: "The number of days is over the limit " +
    "it was checked against.",
  WARNING_SETTINGS_INVALID: "These warning rules are not valid. Check " +
    "each rule.",
  JUSTIFICATION_EXISTS: "This day already has a reason on record.",
  JUSTIFICATION_DECIDED: "This reason has been decided already.",
  MESSAGING_PHONE_INVALID: "That phone number is not valid.",
  MESSAGING_NO_EMPLOYEE: "You have no employee record to opt in with.",
  MESSAGING_NOT_OPTED_IN: "This person has not opted in on their phone.",
  MESSAGING_KIND_OFF: "The company has switched that notice off.",
  MESSAGING_PARAMS: "This notice needs a month or dates to be sent.",
  MESSAGING_SETTINGS_CHANGED: "The settings changed since you opened " +
    "them. Reload and try again.",
  PRIVACY_REMOVAL_OFF: "Removal on request is off in the company policy.",
  PRIVACY_REMOVAL_DECIDED: "This request already has a decision.",
  IP_NOT_ALLOWED: "Sign-in is only allowed from the company's networks. " +
    "This address is not on the list IT has set.",
  IP_LOCKOUT: "Save is blocked. Saving this list would stop your own " +
    "address from signing in. Add a network that holds it first.",
  IP_BAD_CIDR: "Use an address and a size, like 10.20.0.0/24. Bits after " +
    "the size must be zero.",
  SMS_CODE_WRONG: "That code is not right. Try again.",
  SMS_CODE_EXPIRED: "This code has expired. Send a new one.",
  SMS_CODE_LOCKED: "Too many tries. Send a new code to start again.",
  SMS_CODE_RESEND_SOON: "Wait a moment before sending another code.",
  SMS_SIGNIN_OFF: "Mobile-code sign-in is not available here.",
  SMS_SIGNIN_NO_PHONE: "No sign-in phone is stored for this person, so a " +
    "code cannot be sent.",
} satisfies EnNamespace;

declare module "../types" {
  interface EnCatalogParts { errors: typeof errors }
}
