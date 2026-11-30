// NEEDS NATIVE REVIEW: the Arabic below is authored by Claude.
/** Marketing words for the front page (keys start "ovw."). */
export const EN_OV = {
  "ovw.intro": "The figures that matter, each one a link. Sends, " +
    "posts and connections are demos: nothing is sent.",
  "ovw.t.waiting": "Waiting for sign-off",
  "ovw.n.waitingMgr": "Written by others, waiting for you",
  "ovw.n.waitingAll": "Waiting for a manager to sign off",
  "ovw.t.scheduled": "Scheduled",
  "ovw.n.scheduled": "Campaigns with a day set (demo)",
  "ovw.t.sent": "Sent (demo)",
  "ovw.n.sent": "Campaigns run in the demo",
  "ovw.t.leads": "Leads captured",
  "ovw.n.leads": "From forms and event sign-ups",
  "ovw.t.cpl": "Cost per lead",
  "ovw.n.cpl": "Spend entered divided by leads captured",
  "ovw.t.spend": "Spend entered",
  "ovw.n.spend": "Typed in by a person. It posts nothing.",
  "ovw.t.event": "Next event",
  "ovw.n.event": "{day}: {reg} registered, {wait} on the waiting list",
  "ovw.n.noEvent": "No upcoming event.",
  "ovw.t.attention": "Need attention",
  "ovw.n.attention": "Declined drafts to fix",
  "ovw.t.clicks": "Tracked link clicks",
  "ovw.n.clicks": "Counted in the demo only",
  "ovw.t.consent": "Consent",
  "ovw.n.consent": "{ok} with consent recorded, {out} opted out",
  "ovw.attn.title": "Campaigns that need attention",
  "ovw.attn.none": "No declined drafts.",
  "ovw.attn.note": "Declined: {note}",
  "ovw.attn.noNote": "Declined, no note was left.",
  "ovw.f.title": "From reach to converted",
  "ovw.f.reached": "Reached",
  "ovw.f.opened": "Opened",
  "ovw.f.clicked": "Clicked",
  "ovw.f.captured": "Captured",
  "ovw.f.inCrm": "In CRM",
  "ovw.f.qualified": "Qualified",
  "ovw.f.converted": "Converted",
  "ovw.f.alt": "The funnel as a list: {text}",
  "ovw.why.noLead": "No lead has been captured yet.",
  "ovw.why.noSpend": "No spend has been entered yet.",
  "ovw.ex.leads": "Leads captured",
  "ovw.ex.leadsSummary": "Captures attributed to a campaign, from " +
    "forms and event sign-ups.",
  "ovw.ex.cplSummary": "Spend entered by hand divided by the leads " +
    "captured, rounded to the fil.",
  "ovw.ex.spendSummary": "The total of the spend entries a person " +
    "typed in. Removed entries are left out.",
  "ovw.ex.funnelSummary": "Each step counts the people or actions " +
    "that reached it across every campaign.",
  "ovw.ex.from": "Marketing records in this demo",
  "ovw.ex.scope": "All campaigns, demo figures",
  "ovw.ex.rule": "Spend is typed in by a person and posts nothing " +
    "to any ledger.",
  "ovw.ex.left": "Spend that was never entered is not counted.",
  "ovw.ex.captured": "{n} captured",
  "ovw.ex.spent": "{n} spend entries",
  "ovw.ex.stepCpl": "{spend} spent for {n} leads",
  "ovw.ex.stepSpend": "{n} spend entries added",
  "ovw.ex.stepFunnel": "{label}: {n}",
  "ovw.s.title": "How it works",
  "ovw.s1": "Audiences and consent: choose who may be contacted; " +
    "only people with consent recorded are included.",
  "ovw.s2": "Write and sign off: draft a campaign, send it for " +
    "sign-off, and a manager who did not write it signs it off.",
  "ovw.s3": "Run in the demo: schedule or send; the send is a " +
    "simulation and nothing is sent.",
  "ovw.s4": "Capture and attribute: forms, links and events record " +
    "who responded and which campaign it came from.",
  "ovw.s5": "Read the funnel: from reach to converted, with the cost " +
    "per lead worked out from spend a person typed in.",
  "ovw.access": "Your access here: {access}.",
  "ovw.crmOff": "CRM is not in this copy, so captured people are " +
    "kept in Marketing and the later funnel steps stay at zero.",
  "ovw.perf": "Open performance",
} as const;

export const AR_OV: Record<keyof typeof EN_OV, string> = {
  "ovw.intro": "الأرقام المهمة، وكل رقم رابط. الإرسال والنشر " +
    "والاتصالات تجريبية: لا يُرسل شيء.",
  "ovw.t.waiting": "بانتظار التوقيع",
  "ovw.n.waitingMgr": "كتبها آخرون وتنتظرك",
  "ovw.n.waitingAll": "بانتظار توقيع مدير",
  "ovw.t.scheduled": "مجدولة",
  "ovw.n.scheduled": "حملات لها يوم محدد (تجريبي)",
  "ovw.t.sent": "أُرسلت (تجريبي)",
  "ovw.n.sent": "حملات نُفذت في العرض التجريبي",
  "ovw.t.leads": "العملاء المحتملون المسجلون",
  "ovw.n.leads": "من النماذج وتسجيلات الفعاليات",
  "ovw.t.cpl": "تكلفة العميل المحتمل",
  "ovw.n.cpl": "الإنفاق المدخل مقسوماً على العملاء المسجلين",
  "ovw.t.spend": "الإنفاق المدخل",
  "ovw.n.spend": "يكتبه شخص بيده. ولا يُرحَّل إلى أي دفتر.",
  "ovw.t.event": "الفعالية القادمة",
  "ovw.n.event": "{day}: {reg} مسجلاً، {wait} في قائمة الانتظار",
  "ovw.n.noEvent": "لا توجد فعالية قادمة.",
  "ovw.t.attention": "تحتاج إلى انتباه",
  "ovw.n.attention": "مسودات مرفوضة تحتاج إلى تعديل",
  "ovw.t.clicks": "نقرات الروابط المتتبعة",
  "ovw.n.clicks": "تُحتسب في العرض التجريبي فقط",
  "ovw.t.consent": "الإذن",
  "ovw.n.consent": "{ok} لديهم إذن مسجل، {out} ألغوا الاشتراك",
  "ovw.attn.title": "حملات تحتاج إلى انتباه",
  "ovw.attn.none": "لا توجد مسودات مرفوضة.",
  "ovw.attn.note": "مرفوضة: {note}",
  "ovw.attn.noNote": "مرفوضة دون ملاحظة.",
  "ovw.f.title": "من الوصول إلى التحويل",
  "ovw.f.reached": "وصلنا إليهم",
  "ovw.f.opened": "فتحوا",
  "ovw.f.clicked": "نقروا",
  "ovw.f.captured": "سُجلوا",
  "ovw.f.inCrm": "في المبيعات",
  "ovw.f.qualified": "مؤهلون",
  "ovw.f.converted": "تم تحويلهم",
  "ovw.f.alt": "القمع في قائمة: {text}",
  "ovw.why.noLead": "لم يُسجل أي عميل محتمل بعد.",
  "ovw.why.noSpend": "لم يُدخل أي إنفاق بعد.",
  "ovw.ex.leads": "العملاء المحتملون المسجلون",
  "ovw.ex.leadsSummary": "التسجيلات المنسوبة إلى حملة، من النماذج " +
    "وتسجيلات الفعاليات.",
  "ovw.ex.cplSummary": "الإنفاق المدخل يدوياً مقسوماً على العملاء " +
    "المسجلين، مقرباً إلى أقرب فلس.",
  "ovw.ex.spendSummary": "مجموع بنود الإنفاق التي كتبها شخص. البنود " +
    "المحذوفة مستثناة.",
  "ovw.ex.funnelSummary": "كل خطوة تعد الأشخاص أو الإجراءات التي " +
    "بلغتها في كل الحملات.",
  "ovw.ex.from": "سجلات التسويق في هذا العرض التجريبي",
  "ovw.ex.scope": "كل الحملات، أرقام تجريبية",
  "ovw.ex.rule": "الإنفاق يكتبه شخص ولا يُرحَّل إلى أي دفتر.",
  "ovw.ex.left": "الإنفاق الذي لم يُدخل لا يُحتسب.",
  "ovw.ex.captured": "{n} مسجلاً",
  "ovw.ex.spent": "{n} بنداً للإنفاق",
  "ovw.ex.stepCpl": "{spend} أُنفقت مقابل {n} عميلاً محتملاً",
  "ovw.ex.stepSpend": "جُمع {n} بنداً للإنفاق",
  "ovw.ex.stepFunnel": "{label}: {n}",
  "ovw.s.title": "كيف يعمل",
  "ovw.s1": "الجمهور والإذن: اختر من يجوز التواصل معه؛ ويُشمل فقط " +
    "من لديه إذن مسجل.",
  "ovw.s2": "اكتب ووقّع: أعدّ حملة وأرسلها للتوقيع، ويوقّعها مدير " +
    "لم يكتبها.",
  "ovw.s3": "شغّل في العرض التجريبي: جدول أو أرسل؛ الإرسال محاكاة " +
    "ولا يُرسل شيء.",
  "ovw.s4": "سجّل وانسب: النماذج والروابط والفعاليات تسجل من " +
    "استجاب ومن أي حملة جاء.",
  "ovw.s5": "اقرأ القمع: من الوصول إلى التحويل، مع تكلفة العميل " +
    "المحتمل محسوبة من إنفاق كتبه شخص.",
  "ovw.access": "صلاحيتك هنا: {access}.",
  "ovw.crmOff": "المبيعات غير موجودة في هذه النسخة، فيُحفظ " +
    "المسجلون في التسويق وتبقى خطوات القمع اللاحقة عند الصفر.",
  "ovw.perf": "افتح الأداء",
};
