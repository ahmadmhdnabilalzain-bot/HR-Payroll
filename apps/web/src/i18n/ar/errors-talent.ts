// NEEDS NATIVE REVIEW: authored by Claude, not yet confirmed by a
// native speaker.
import type { talentErrors as en } from "../en/errors-talent";

export const talentErrors: Record<keyof typeof en, string> = {
  SETTINGS_VERSION_CONFLICT: "غيّر شخص آخر هذه الإعدادات. أعد تحميلها " +
    "وحاول مرة أخرى.",
};
