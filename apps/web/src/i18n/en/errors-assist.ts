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
};
