// NEEDS NATIVE REVIEW: authored by Claude, not yet confirmed by a
// native speaker.
import type { enB } from "./en-b";
import type { Msg } from "./types";

export const arB: Record<keyof typeof enB, Msg> = {
  "approvals.signOff": "اعتماد",
  "approvals.signingOff": "جارٍ الاعتماد...",
  "approvals.signedOff": "تم الاعتماد",
  "approvals.confirmed": "القرار، {outcome}: {title}",
  "expiries.expired": "منتهية",
};
