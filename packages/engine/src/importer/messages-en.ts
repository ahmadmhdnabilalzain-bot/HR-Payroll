/**
 * Wording for the import findings, English and Arabic, one key per
 * finding code, same {placeholders} in both. Logic returns codes and
 * params only; a caller renders them here.
 */
export const EN: Record<string, string> = {
  IMPORT_REQUIRED: "{column} is required.",
  IMPORT_TEXT_TOO_LONG: "{column} is longer than {max} characters.",
  IMPORT_NOT_EMAIL: '"{value}" is not an email address.',
  IMPORT_NOT_NUMBER: '"{value}" is not a number.',
  IMPORT_NOT_WHOLE: '{column} must be a whole number, not "{value}".',
  IMPORT_NEGATIVE: "{column} cannot be negative.",
  IMPORT_NUMBER_E_NOTATION: '"{value}" is in E notation, which Excel ' +
    "writes when it shows a number rounded, so its last digits may be " +
    "lost. In Excel format the column as Number (or Text) to show the " +
    "full value, save, and upload again.",
  IMPORT_NUMBER_MIXED: '"{value}" cannot be read: this file writes ' +
    'numbers both ways (for example "{pointExample}" with a decimal ' +
    'point and "{commaExample}" with a decimal comma), so it is not ' +
    "clear what this one means. Use one number format throughout the " +
    "file.",
  IMPORT_NUMBER_COMMA_DECIMAL: '"{value}" uses a comma as the decimal ' +
    "separator, but the other numbers in this file use a point. Use one " +
    "number format throughout the file.",
  IMPORT_NUMBER_COMMA_DECIMAL_EG: '"{value}" uses a comma as the ' +
    "decimal separator, but the other numbers in this file use a point " +
    '(for example "{example}"). Use one number format throughout the ' +
    "file.",
  IMPORT_NUMBER_POINT_DECIMAL: '"{value}" uses a point as the decimal ' +
    "separator, but the other numbers in this file use a comma. Use one " +
    "number format throughout the file.",
  IMPORT_NUMBER_POINT_DECIMAL_EG: '"{value}" uses a point as the ' +
    "decimal separator, but the other numbers in this file use a comma " +
    '(for example "{example}"). Use one number format throughout the ' +
    "file.",
  IMPORT_NUMBER_AMBIGUOUS: '"{value}" could mean {whole} or {decimal}, ' +
    "and nothing else in this file shows which number format it uses. " +
    "Write it without the separator, as {whole} or {decimal}.",
  IMPORT_NOT_DATE_DMY: '"{value}" is not a date. Write it as ' +
    "2025-10-31 or 31/10/2025.",
  IMPORT_NOT_DATE_MDY: '"{value}" is not a date. This file is read ' +
    "month first: write it as 10/31/2025 or 2025-10-31.",
  IMPORT_NOT_YES_NO: '{column} must be Yes or No, not "{value}".',
  IMPORT_NOT_ALLOWED: '"{value}" is not a valid {column}. Use one of: ' +
    "{allowed}.",
  IMPORT_DUPLICATE: "{column} {key} already appears on row {first}. " +
    "Each one may appear only once.",
  IMPORT_DUPLICATE_HIDDEN: "{column} already appears on row {first}. " +
    "Each one may appear only once.",
  IMPORT_DEBIT_AND_CREDIT: "Enter the amount as a debit or as a credit, " +
    "not both.",
  IMPORT_NO_DEBIT_OR_CREDIT: "Enter a debit or a credit amount.",
  IMPORT_IBAN_LENGTH: "{column} has the wrong length for its country.",
  IMPORT_CSV_UNCLOSED_QUOTE: "A quoted value that starts on line {line} " +
    'of the file is never properly closed (a " with no matching " after ' +
    "it, before the next separator or line end). Fix or remove that " +
    "quote and upload the file again; nothing was read.",
  IMPORT_CSV_TOO_MANY_CELLS: "The file has more than {max} cells, more " +
    "than can be read safely. Split it into smaller files.",
};
