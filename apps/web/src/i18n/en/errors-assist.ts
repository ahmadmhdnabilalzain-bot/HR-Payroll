/** Messages for Plan 17's error codes (import, chat, assistant). */
export const assistErrors = {
  IMPORT_FILE_TYPE: "Upload a CSV or .xlsx file. Save older Excel " +
    "files as .xlsx first.",
  IMPORT_FILE_ENCRYPTED: "The file is password protected. Remove the " +
    "password and upload it again.",
  IMPORT_FILE_TOO_LARGE: "The file is larger than 5 MB. Split it into " +
    "smaller files.",
  IMPORT_FILE_TOO_COMPLEX: "The workbook is too large or complex to " +
    "read. Save it as CSV and try again.",
  IMPORT_PARSE_FAILED: "The file could not be read. Check it for a " +
    "missing quote or a damaged sheet.",
  IMPORT_EMPTY: "The file has no data rows under the header.",
  IMPORT_TOO_MANY_ROWS: "The file has more than 5,000 rows. Split it " +
    "into smaller files.",
  IMPORT_TOO_MANY_COLUMNS: "The file has more than 100 columns.",
  IMPORT_CELL_TOO_LONG: "A cell is longer than 1,000 characters.",
  IMPORT_MAPPING_INVALID: "The column choices are not valid. Check that " +
    "each column is used once.",
  IMPORT_NOT_EDITABLE: "This import can no longer be changed.",
  IMPORT_NOT_MAPPED: "Choose the columns before checking the file.",
  IMPORT_NOT_VALIDATED: "Check the file and fix every error before importing " +
    "it.",
  IMPORT_PLAN_CHANGED: "Your data changed since the file was checked. Check " +
    "it again before importing.",
  IMPORT_KIND_NOT_COMMITTABLE: "Payroll results are only compared in a " +
    "parallel run. They are never imported.",
  IMPORT_APPLY_FAILED: "One row could not be saved, so nothing was imported. " +
    "Fix the row and try again.",
  IMPORT_NOT_COMMITTED: "Only a completed import can be rolled back.",
  IMPORT_ROLLBACK_BLOCKED: "This import cannot be rolled back. The report " +
    "lists what blocks it.",
  IMPORT_KIND_MISMATCH: "Choose an import of payroll results for the " +
    "comparison.",
  IMPORT_MAPPING_INCOMPLETE: "Choose the columns for employee number, gross " +
    "and net first.",
  PAGE_SLUG_TAKEN: "Another page already uses this web address. Choose " +
    "another.",
  INTRANET_LINK_INVALID: "Links must start with https://.",
  POST_NOT_DRAFT: "This post is no longer a draft.",
  CHAT_DISABLED: "Chat is switched off for this company.",
  DMS_DISABLED: "Direct messages are switched off for this company.",
  CHANNEL_NAME_TAKEN: "Another channel already has this name.",
  CHANNEL_ARCHIVED: "This channel is archived. Messages cannot be added.",
  NOT_CHANNEL_MEMBER: "Join this channel first.",
  CHAT_FILE_AUDIENCE: "Some people in this chat cannot see that document, " +
    "so it cannot be shared here.",
  MESSAGE_NOT_EDITABLE: "This message can no longer be changed.",
};
