import { TRN_FORMAT_NOTE, type TrnCheck } from "@payroll/contract";
import { participantIdFor, tinFromTrn } from "@payroll/engine";

/** The assumed shape (Ruling 9): 15 digits, no check digit. */
const TRN_SHAPE = /^\d{15}$/;

/** Pure: shape check, then TIN and participant id from the engine. */
export function checkTrn(text: string): TrnCheck {
  if (!TRN_SHAPE.test(text)) {
    return { valid: false, problems: ["NOT_15_DIGITS"], tin: null,
      participantId: null, note: TRN_FORMAT_NOTE };
  }
  return { valid: true, problems: [], tin: tinFromTrn(text),
    participantId: participantIdFor(text), note: TRN_FORMAT_NOTE };
}
