// NEEDS NATIVE REVIEW: authored by Claude, not yet confirmed by a
// native speaker.
import type { dedbasis as en } from "../en/dedbasis";
import type { ArOf } from "../types";

export const dedbasis: ArOf<typeof en> = {
  title: "أساس الاستقطاع",
  lede: "المبلغ الذي يُؤخذ منه كل نوع من الاستقطاعات: الراتب الأساسي " +
    "أو إجمالي الراتب أو صافي الراتب قبل ذلك الاستقطاع. إلى أن تقرر " +
    "سياسة هذه الشركة غير ذلك يبقى الاستقطاع المبلغ الثابت المطلوب.",
  typeFine: "الغرامات والجزاءات",
  typeLoan: "أقساط القروض",
  typeAdvance: "سلف الراتب",
  typeCorrection: "التصحيحات والاسترداد",
  typeOther: "استقطاعات أخرى",
  current: "الحالي: مبلغ ثابت كما طُلب، وحد المادة 25 يقرأ الأجر " +
    "المستحق",
  basisLabel: "يُؤخذ من",
  optCurrent: "الحالي: مبلغ ثابت كما طُلب",
  optBasic: "الراتب الأساسي",
  optGross: "إجمالي الراتب",
  optNet: "صافي الراتب قبل هذا الاستقطاع",
  percentLabel: "النسبة منه",
  percentHelp: "حصة من الأساس من 0 إلى 100. ويطبق محرك الرواتب حدود " +
    "المادة 25 كما هي.",
  save: "حفظ السياسة",
  saved: "تم حفظ أساس الاستقطاع",
  noVersion: "لا توجد نسخة محفوظة بعد: يبقى كل استقطاع على أساسه " +
    "الحالي.",
  version: "النسخة {n}، حُفظت في {on}",
  draftNote: "تعرض هذه الأرقام ما ستأخذه السياسة أعلاه إذا حفظتها.",
  listTitle: "الاستقطاعات في دورة {month}",
  listNone: "لا يوجد استقطاع من هذا النوع في الدورة.",
  nobody: "لا أحد لديه هذا النوع من الاستقطاع في دورة {month}.",
  colPerson: "الشخص",
  colType: "النوع",
  colToday: "اليوم",
  colUnder: "بحسب السياسة",
  colChange: "التغير في صافي الراتب",
  takenFrom: "يُؤخذ من: {basis}",
  keepsCurrent: "يبقى كما هو",
  deferred: "فوق حد المادة 25، ينتظر شهرًا لاحقًا:",
  sumBefore: "صافي رواتب هؤلاء الأشخاص اليوم",
  sumAfter: "صافي رواتب هؤلاء الأشخاص بحسب السياسة",
  basisBasic: "الأساسي",
  basisGross: "الإجمالي",
  basisNet: "الصافي",
  outside: "تقرأ الموارد البشرية والمدير العام هذه الصفحة فقط.",
  readOnly: "يقرأ المدير العام هذه الصفحة؛ والموارد البشرية تغيّر " +
    "السياسة.",
};

declare module "../types" {
  interface ArCatalogParts { dedbasis: typeof dedbasis }
}
