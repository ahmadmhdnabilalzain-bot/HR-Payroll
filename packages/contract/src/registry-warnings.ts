import type { z } from "zod";
import * as warnings from "./warnings";

/** Warnings and day justifications (OpenAPI components, EXAMPLES). */
const NAMES = ["WarningSettings", "WarningSettingsPut",
  "WarningSuggestion", "WarningSuggestionList", "WarningCaseCreate",
  "WarningStatementInput", "WarningLetterEdit", "WarningTextInput",
  "WarningRevokeInput", "WarningSanctionInput", "WarningSanction",
  "WarningCase", "WarningCaseList", "DayJustificationCreate",
  "DayJustificationDecision", "DayJustification",
  "DayJustificationList"];

export const WARNING_SCHEMAS: Readonly<Record<string, z.ZodType>> =
  Object.fromEntries(NAMES.map((n) => {
    const s = (warnings as Record<string, unknown>)[n];
    if (s === undefined) throw new Error(`no schema ${n}`);
    return [n, s as z.ZodType];
  }));
