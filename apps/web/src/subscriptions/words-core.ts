/** Core pages: tabs, overview, contracts, access. Keys: tab.* ov.* co.* */
export const EN_CORE = {
  "tab.label": "Subscriptions pages",
  "tab.home": "Overview",
  "tab.contracts": "Contracts",
  "tab.billing": "Billing",
  "tab.renewals": "Renewals",
  "tab.plans": "Plans",
  "tab.statements": "Statements",
  "na.title": "Subscriptions",
  "na.body": "This page is not open to your seat.",
  "who.team": "The team",
} as const;
export const AR_CORE: Record<keyof typeof EN_CORE, string> = {
  "tab.label": "صفحات الاشتراكات",
  "tab.home": "نظرة عامة",
  "tab.contracts": "العقود",
  "tab.billing": "الفوترة",
  "tab.renewals": "التجديدات",
  "tab.plans": "الباقات",
  "tab.statements": "الكشوف",
  "na.title": "الاشتراكات",
  "na.body": "هذه الصفحة غير متاحة لمقعدك.",
  "who.team": "الفريق",
};
