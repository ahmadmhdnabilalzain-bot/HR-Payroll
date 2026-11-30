// NEEDS NATIVE REVIEW: authored by Claude, not yet confirmed by a
// native speaker.
import type { payCorrectionErrors as en } from
  "../en/errors-pay-correction";

export const payCorrectionErrors: Record<keyof typeof en, string> = {
  PAY_CORRECTION_NOT_DRAFT: "تم البت في هذا التصحيح أو إلغاؤه من قبل.",
  PAY_CORRECTION_PERSON_NOT_IN_RUN: "يذكر أحد البنود شخصًا ليس له قسيمة " +
    "راتب في هذا المسير.",
};
