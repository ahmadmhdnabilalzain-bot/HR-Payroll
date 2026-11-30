/**
 * Words shared by every Manufacturing page. Decisions are "sign off",
 * "book" and "decline", never "approved". No sentence says a figure is
 * valid, certified or accepted by anyone: costs are shown at standard
 * and nothing more. Arabic is authored by Claude, not yet native
 * reviewed.
 */
export const COMMON_EN = {
  "tab.label": "Manufacturing pages",
  "tab.home": "Overview", "tab.parts": "Parts",
  "tab.boms": "Bills of materials", "tab.routings": "Routings",
  "tab.orders": "Orders", "tab.mrp": "Material plan",
  "tab.capacity": "Capacity", "tab.costing": "Costing",
  "method.line": "Costs are standard costs in dirhams, worked out from " +
    "each bill of materials and routing. Journals go to the books " +
    "through the ledger, one per event. Demo workshop, made-up figures.",
  "wall.title": "Manufacturing",
  "wall.body": "This area is open to HR and the General manager. Your " +
    "seat does not show part costs or order values.",
  "why.bad-date": "That is not a valid day.",
  "why.closed-month": "That month is closed in the books.",
  "why.soft-closed-month": "That month is closed for ordinary entries.",
  "why.no-open-month": "The books have no open month for that day.",
  "why.refused": "That step was not accepted. Check the quantities, " +
    "the stock on hand and the day.",
  "who.team": "The team",
} as const;

export const COMMON_AR: Record<keyof typeof COMMON_EN, string> = {
  "tab.label": "صفحات التصنيع",
  "tab.home": "نظرة عامة", "tab.parts": "الأصناف",
  "tab.boms": "قوائم المواد", "tab.routings": "المسارات",
  "tab.orders": "الأوامر", "tab.mrp": "تخطيط المواد",
  "tab.capacity": "الطاقة", "tab.costing": "التكلفة",
  "method.line": "التكاليف تكاليف معيارية بالدرهم، محسوبة من كل قائمة " +
    "مواد ومسار. تذهب القيود إلى الدفاتر عبر دفتر الأستاذ، قيد لكل حدث. " +
    "ورشة تجريبية وأرقام مختلقة.",
  "wall.title": "التصنيع",
  "wall.body": "هذا القسم مفتوح للموارد البشرية والمدير العام. مقعدك لا " +
    "يعرض تكاليف الأصناف ولا قيم الأوامر.",
  "why.bad-date": "هذا ليس يوماً صالحاً.",
  "why.closed-month": "هذا الشهر مغلق في الدفاتر.",
  "why.soft-closed-month": "هذا الشهر مغلق للقيود العادية.",
  "why.no-open-month": "لا يوجد في الدفاتر شهر مفتوح لهذا اليوم.",
  "why.refused": "لم تُقبل هذه الخطوة. راجع الكميات والمخزون المتوفر " +
    "واليوم.",
  "who.team": "الفريق",
};
