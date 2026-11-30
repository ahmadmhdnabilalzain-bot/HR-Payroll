// NEEDS NATIVE REVIEW: authored by Claude, not yet confirmed by a
// native speaker.
import { deepFreeze } from "../freeze";

export const AR: Record<string, string> = deepFreeze({
  "line.full": "{label}",
  "line.partial": "{label}: خُصم {taken} من أصل {remaining} (الحد الشهري " +
    "للغرامات {limit})، ويُرحَّل {carried} إلى الشهر القادم",
});
