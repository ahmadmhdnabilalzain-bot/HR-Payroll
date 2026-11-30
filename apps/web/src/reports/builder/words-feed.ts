// NEEDS NATIVE REVIEW: every Arabic text below is authored by Claude, not
// yet confirmed by a native speaker (the advisor method convention).
import { useCallback } from "react";
import { useLocale } from "../../i18n/LocaleProvider";

/** Words of the "Link to BI tools" page; same {holes} in both languages. */
export const WF = {
  title: { en: "Link to BI tools", ar: "الربط بأدوات ذكاء الأعمال" },
  lede: {
    en: "Let a BI tool or a spreadsheet read your data, read only, with " +
      "a token of its own.",
    ar: "اسمح لأداة ذكاء الأعمال أو جدول البيانات بقراءة بياناتك، للقراءة " +
      "فقط، برمز خاص بها.",
  },
  ruleHead: { en: "How the feed works", ar: "كيف تعمل التغذية" },
  rule1: { en: "It is read only: a client can read, never change.",
    ar: "للقراءة فقط: يستطيع العميل القراءة ولا يستطيع التغيير." },
  rule2: {
    en: "One token per client, and each token lists the datasets it may " +
      "read. Any other dataset is refused.",
    ar: "رمز واحد لكل عميل، ويحدد كل رمز مجموعات البيانات المسموح له " +
      "بقراءتها. أي مجموعة أخرى تُرفض.",
  },
  rule3: {
    en: "A column that holds one person's pay is never in a feed, unless " +
      "the token was made by HR or the General manager and carries the " +
      "separate pay scope.",
    ar: "العمود الذي يحمل راتب شخص بعينه لا يظهر في أي تغذية، إلا إذا " +
      "أنشأ الرمز مسؤول الموارد البشرية أو المدير العام وكان يحمل نطاق " +
      "الرواتب المنفصل.",
  },
  rule4: {
    en: "The IT seat never reads pay, and its tokens are refused.",
    ar: "مقعد تقنية المعلومات لا يقرأ الرواتب أبداً، وتُرفض رموزه.",
  },
  rule5: {
    en: "Text that a spreadsheet would read as a formula is written with " +
      "a leading apostrophe, so it stays text.",
    ar: "النص الذي قد يقرأه جدول البيانات كمعادلة يُكتب بفاصلة عليا في " +
      "بدايته، ليبقى نصاً.",
  },
  rule6: {
    en: "Each token has its own limit of requests a minute; a page holds " +
      "at most {max} rows and you ask for the next with the cursor.",
    ar: "لكل رمز حد خاص من الطلبات في الدقيقة؛ وتحمل الصفحة {max} صف " +
      "كحد أقصى، وتطلب التالية بالمؤشر.",
  },
  rule7: {
    en: "Vendor connectors: none is claimed. Any tool that reads CSV or JSON " +
      "over HTTPS with a bearer header can use it.",
    ar: "لا ندّعي وجود موصل لأي مورّد: يمكن لأي أداة تقرأ CSV أو JSON عبر " +
      "HTTPS مع ترويسة حامل أن تستخدمها.",
  },
  datasetsHead: { en: "Datasets you may read",
    ar: "مجموعات البيانات المتاحة لك" },
  dsNone: { en: "No dataset is open to your seat.",
    ar: "لا توجد مجموعة بيانات متاحة لمقعدك." },
  dsName: { en: "Dataset", ar: "مجموعة البيانات" },
  dsId: { en: "Id in the address", ar: "المعرّف في العنوان" },
  dsCols: { en: "Columns in a feed", ar: "الأعمدة في التغذية" },
  dsPay: { en: "Pay columns left out", ar: "أعمدة الرواتب المستبعدة" },
  tokensHead: { en: "Tokens", ar: "الرموز" },
  tokensNone: { en: "No token yet. Add one for each client.",
    ar: "لا يوجد رمز بعد. أضف رمزاً لكل عميل." },
  clientLabel: { en: "Client name", ar: "اسم العميل" },
  clientHint: { en: "For example, a BI workspace or a spreadsheet.",
    ar: "مثلاً مساحة عمل لذكاء الأعمال أو جدول بيانات." },
  tokenDatasets: { en: "Datasets this token may read",
    ar: "مجموعات البيانات التي يقرأها هذا الرمز" },
  tokenPick: { en: "Allow {name}", ar: "السماح بـ {name}" },
  tokenAdd: { en: "Add token", ar: "إضافة رمز" },
  tokenAdded: { en: "Added a token for {client}",
    ar: "تمت إضافة رمز لـ {client}" },
  tokenNeed: { en: "Name the client and tick at least one dataset.",
    ar: "اكتب اسم العميل وحدد مجموعة بيانات واحدة على الأقل." },
  secretHead: { en: "Secret for {client}", ar: "السر الخاص بـ {client}" },
  secretOnce: {
    en: "Shown once. It is not kept: copy it now.",
    ar: "يظهر مرة واحدة. لا يُحفظ: انسخه الآن.",
  },
  demoToken: { en: "Demo token, not a real credential",
    ar: "رمز تجريبي، وليس بيانات اعتماد حقيقية" },
  secretClose: { en: "I have copied it", ar: "نسختُه" },
  tokClient: { en: "Client", ar: "العميل" },
  tokStart: { en: "Starts with", ar: "يبدأ بـ" },
  tokData: { en: "Datasets", ar: "مجموعات البيانات" },
  tokBy: { en: "Made by", ar: "أنشأه" },
  tokOn: { en: "On", ar: "بتاريخ" },
  tokState: { en: "State", ar: "الحالة" },
  tokActive: { en: "Active", ar: "فعّال" },
  tokRevoked: { en: "Revoked", ar: "ملغى" },
  tokRevokeBtn: { en: "Revoke", ar: "إلغاء" },
  tokRevoke: { en: "Revoke {client}", ar: "إلغاء رمز {client}" },
  tokRevokedDone: { en: "Revoked the token for {client}",
    ar: "تم إلغاء رمز {client}" },
  tokSeat: { en: "This seat", ar: "هذا المقعد" },
  demoHead: { en: "Demo feed", ar: "تغذية تجريبية" },
  demoLede: {
    en: "What the endpoint would return for your seat, from the demo's " +
      "own data. The first {n} rows are shown.",
    ar: "ما ستعيده نقطة النهاية لمقعدك، من بيانات العرض التجريبي نفسها. " +
      "تُعرض أول {n} صفوف.",
  },
  demoPick: { en: "Dataset to preview", ar: "مجموعة البيانات للمعاينة" },
  demoFormat: { en: "Format", ar: "الصيغة" },
  demoCsv: { en: "CSV", ar: "CSV" },
  demoJson: { en: "JSON", ar: "JSON" },
  demoCsvLabel: { en: "CSV preview", ar: "معاينة CSV" },
  demoJsonLabel: { en: "JSON preview", ar: "معاينة JSON" },
  demoMasked: {
    en: "Amounts are hidden for your seat, so the feed shows the mask.",
    ar: "المبالغ مخفية لمقعدك، لذلك تعرض التغذية القناع.",
  },
  demoPayDropped: {
    en: "Pay columns are not in the feed: {cols}.",
    ar: "أعمدة الرواتب ليست في التغذية: {cols}.",
  },
  demoRows: { en: "{n} rows in the dataset",
    ar: "{n} صفاً في مجموعة البيانات" },
  dlCsv: { en: "Download CSV", ar: "تنزيل CSV" },
  dlJson: { en: "Download JSON", ar: "تنزيل JSON" },
  dlDone: { en: "Downloaded {name}", ar: "تم تنزيل {name}" },
  curlHead: { en: "Read it from a tool", ar: "اقرأها من أداة" },
  curlNote: {
    en: "Replace the host, the company id and the token with your own.",
    ar: "استبدل المضيف ومعرّف الشركة والرمز بما يخصك.",
  },
  howRows: { en: "How the row count and masking work",
    ar: "كيف يُحسب عدد الصفوف والإخفاء" },
  exTitle: { en: "Feed of {name}", ar: "تغذية {name}" },
  exSummary: {
    en: "The feed holds the dataset's rows with the pay columns left " +
      "out, and amounts masked while they are hidden.",
    ar: "تحمل التغذية صفوف مجموعة البيانات دون أعمدة الرواتب، وتُخفى " +
      "المبالغ ما دامت مخفية.",
  },
  exSubject: { en: "Feed of {name}", ar: "تغذية {name}" },
  exRows: { en: "Rows in the feed", ar: "الصفوف في التغذية" },
  exStepSource: { en: "Rows come from {from}", ar: "تأتي الصفوف من {from}" },
  exStepPay: { en: "Left out, one person's pay: {cols}",
    ar: "مستبعد، راتب شخص بعينه: {cols}" },
  exStepMask: { en: "Shown as the mask for your seat: {cols}",
    ar: "يظهر كقناع لمقعدك: {cols}" },
  exStepNone: { en: "No column is left out or masked.",
    ar: "لا يُستبعد ولا يُقنَّع أي عمود." },
  exRule: {
    en: "A feed never holds pay, and an amount stays masked while " +
      "amounts are hidden or for the IT seat.",
    ar: "لا تحمل التغذية الرواتب أبداً، ويبقى المبلغ مقنّعاً ما دامت " +
      "المبالغ مخفية أو لمقعد تقنية المعلومات.",
  },
  exCite: { en: "Product rule for the BI feed",
    ar: "قاعدة المنتج لتغذية ذكاء الأعمال" },
  exNone: { en: "Nothing else is left out.", ar: "لا شيء آخر مستبعد." },
  exScope: { en: "Link to BI tools, this screen only",
    ar: "الربط بأدوات ذكاء الأعمال، هذه الشاشة فقط" },
  exInput: { en: "Dataset", ar: "مجموعة البيانات" },
} as const;

export type WFKey = keyof typeof WF;

const fill = (s: string, vars?: Readonly<Record<string, string | number>>)
  : string => vars === undefined ? s
  : s.replace(/\{(\w+)\}/g, (m, k: string) =>
    vars[k] === undefined ? m : String(vars[k]));

/** `(key, vars?) => text` in the reader's language. */
export function useWF(): (key: WFKey, vars?: Readonly<Record<string,
  string | number>>) => string {
  const { lang } = useLocale();
  return useCallback((key, vars) => fill(WF[key][lang], vars), [lang]);
}
