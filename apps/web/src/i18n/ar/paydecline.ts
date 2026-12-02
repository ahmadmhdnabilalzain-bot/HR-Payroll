// NEEDS NATIVE REVIEW: authored by Claude, not yet confirmed by a
// native speaker.
/** The pay side's decline sheet titles (ui/decline). */
import type { paydecline as en } from "../en/paydecline";
import type { ArOf } from "../types";

export const paydecline: ArOf<typeof en> = {
  submit: "ارفض",
  declineLabel: "رفض",
  claimTitle: "لماذا ترفض مطالبة {name}؟",
  partTitle: "لماذا ترفض {what}؟",
  runTitle: "لماذا ترفض مسير الرواتب هذا؟",
  bonusTitle: "لماذا ترفض دفعة المكافأة هذه؟",
  deskBonusTitle: "لماذا ترفض مسودة تجمّع المكافآت هذه؟",
  commissionTitle: "لماذا ترفض عمولة هذا الشهر؟",
  agentTitle: "لماذا ترفض عمولات الوكلاء هذه؟",
  fineTitle: "لماذا ترفض هذه الغرامة؟",
  correctionTitle: "لماذا ترفض هذا التصحيح؟",
  otherTitle: "لماذا ترفض هذه الدفعة؟",
  loanTitle: "لماذا ترفض هذا الطلب؟",
};

declare module "../types" {
  interface ArCatalogParts { paydecline: typeof paydecline }
}
