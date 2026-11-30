// NEEDS NATIVE REVIEW: every Arabic text below is authored by Claude, not
// yet confirmed by a native speaker (the advisor method convention).
import { useCallback } from "react";
import { useLocale } from "../i18n/LocaleProvider";

/**
 * The bank feed's words, English and Arabic together. A test holds that
 * every key has both, that the placeholders agree, and that no text
 * claims a real bank is reached or a regulator accepts anything.
 */
type Pair = readonly [en: string, ar: string];

export const WORDS = {
  "title": ["Bank feeds", "موجزات البنك"],
  "lede": ["Which bank feeds are on, what each one last read, and what it " +
    "added to bank reconciliation.",
  "أي موجزات البنك مفعّلة، وما قرأه كل موجز آخر مرة، وما أضافه إلى " +
    "مطابقة الحساب البنكي."],
  "demo.name": ["Demo feed", "موجز تجريبي"],
  "demo.badge": ["Demo feed", "موجز تجريبي"],
  "demo.note": ["Nothing real is contacted. The lines are fictional ones " +
    "for the {account}, made the same way every time.",
  "لا يُتصل بأي جهة حقيقية. البنود خيالية لـ {account} وتُنشأ بالطريقة " +
    "نفسها في كل مرة."],
  "live.name": ["Live bank feed", "موجز البنك المباشر"],
  "live.note": ["No bank is connected, and none is assumed. A live feed " +
    "refuses until a connection exists and the name of a secret is set.",
  "لا يوجد بنك متصل ولا يُفترض أي بنك. يرفض الموجز المباشر إلى أن يوجد " +
    "اتصال ويُحدَّد اسم السر."],
  "state.demo": ["Demo feed", "موجز تجريبي"],
  "state.none": ["Not connected", "غير متصل"],
  "state.last": ["Last read {date}", "آخر قراءة {date}"],
  "state.never": ["Not read yet", "لم يُقرأ بعد"],
  "read": ["Read the feed", "اقرأ الموجز"],
  "readLive": ["Try the live feed", "جرّب الموجز المباشر"],
  "toast.read": ["Demo feed read: {added} new, {dups} skipped",
    "قُرئ الموجز التجريبي: {added} جديد، {dups} متخطى"],
  "toast.fail": ["The live feed is not connected. Nothing was read.",
    "الموجز المباشر غير متصل. لم يُقرأ شيء."],
  "only.hr": ["HR reads the feeds. You can see the figures.",
    "الموارد البشرية تقرأ الموجزات. يمكنك الاطلاع على الأرقام."],
  "locked": ["This month is signed off, so the feed cannot add to it.",
    "هذا الشهر موقَّع، فلا يمكن للموجز أن يضيف إليه."],
  "f.last": ["Last read", "آخر قراءة"],
  "f.received": ["Lines received", "البنود المستلمة"],
  "f.matched": ["Lines already matched", "البنود المطابقة"],
  "f.dups": ["Duplicates skipped", "المكرر المتخطى"],
  "f.errors": ["Errors", "الأخطاء"],
  "f.explain": ["Explain", "اشرح"],
  "f.close": ["Close", "إغلاق"],
  "x.title": ["{feed}: {figure}", "شرح {figure}: {feed}"],
  "x.last": ["The day of the latest read that worked, on the demo's own " +
    "clock (the as-of date). It is not the time of day and not read from " +
    "any bank.",
  "يوم آخر قراءة نجحت، حسب ساعة العرض نفسها (تاريخ الاحتساب). ليس " +
    "وقت اليوم ولا يُقرأ من أي بنك."],
  "x.received": ["Every line the feed handed over, added across all reads. " +
    "A second read repeats the last day, so those lines count again here.",
  "كل بند سلّمه الموجز، مجموعاً عبر كل القراءات. القراءة الثانية تكرر " +
    "اليوم الأخير، فتُحسب بنوده هنا مرة أخرى."],
  "x.matched": ["Lines this feed delivered that the reconciliation " +
    "has matched to a payroll item on its own or by a person. It is read " +
    "from the reconciliation now, so it moves as exceptions are settled.",
  "البنود التي سلّمها الموجز وطابقتها المطابقة البنكية مع بند من " +
    "الرواتب تلقائياً أو بيد شخص. تُقرأ من المطابقة الآن، فتتغير مع " +
    "معالجة الاستثناءات."],
  "x.dups": ["Lines skipped because a bank's own reference was already " +
    "held, or came twice in one read. The reconciliation still shows a " +
    "repeated bank line as its own exception for a person to decide.",
  "بنود تُخطّيت لأن مرجع البنك كان محفوظاً أو جاء مرتين في قراءة " +
    "واحدة. تبقى المطابقة تعرض البند المكرر استثناءً مستقلاً ليقرر شخص."],
  "x.errors": ["Reads that failed. A live feed with no connection fails " +
    "with the code NOT_CONNECTED; the Demo feed has none.",
  "قراءات فشلت. الموجز المباشر بلا اتصال يفشل بالرمز NOT_CONNECTED؛ " +
    "والموجز التجريبي لا أخطاء له."],
  "x.reads": ["The reads behind this figure", "القراءات وراء هذا الرقم"],
  "x.noReads": ["No read yet.", "لا قراءة بعد."],
  "x.read": ["Read {n}: {date}, {received} received, {added} new, " +
    "{dups} skipped", "القراءة {n}: {date}، {received} مستلم، {added} " +
    "جديد، {dups} متخطى"],
  "x.readFailed": ["Read {n}: {date}, not connected",
    "القراءة {n}: {date}، غير متصل"],
  "log": ["Reads", "القراءات"],
  "log.none": ["Nothing has been read yet.", "لم يُقرأ شيء بعد."],
  "col.n": ["No.", "الرقم"],
  "col.when": ["When", "متى"],
  "col.by": ["By", "بواسطة"],
  "col.feed": ["Feed", "الموجز"],
  "col.received": ["Received", "المستلم"],
  "col.new": ["New", "الجديد"],
  "col.skipped": ["Skipped", "المتخطى"],
  "col.result": ["Result", "النتيجة"],
  "res.ok": ["Read", "قُرئ"],
  "res.fail": ["Not connected", "غير متصل"],
  "open.recon": ["Open bank reconciliation", "افتح مطابقة الحساب البنكي"],
  "recon.note": ["Lines that arrive by feed carry the tag Demo feed on the " +
    "bank reconciliation.", "البنود الواصلة عبر الموجز تحمل وسم «موجز " +
    "تجريبي» في مطابقة الحساب البنكي."],
  "tag": ["Demo feed", "موجز تجريبي"],
  "recon.read": ["Read the feed", "اقرأ الموجز"],
  "recon.hint": ["Or read the {name}: nothing real is contacted, and the " +
    "statement lines arrive by themselves.",
  "أو اقرأ {name}: لا يُتصل بأي جهة حقيقية وتصل بنود الكشف تلقائياً."],
  "recon.file": ["Demo feed: {account}", "موجز تجريبي: {account}"],
  "recon.status": ["Bank feeds", "موجزات البنك"],
} as const satisfies Record<string, Pair>;

export type WordKey = keyof typeof WORDS;
export type Vars = Record<string, string | number>;

const fill = (text: string, vars: Vars): string =>
  text.replace(/\{(\w+)\}/g, (all, k: string) => {
    const v = vars[k];
    return v === undefined ? all : String(v);
  });

/** One word in one language. */
export function say(lang: "en" | "ar", key: WordKey, vars: Vars = {})
  : string {
  const pair: Pair = WORDS[key];
  return fill(pair[lang === "ar" ? 1 : 0], vars);
}

export type Say = (key: WordKey, vars?: Vars) => string;

/** The words in the language the person reads. */
export function useSay(): Say {
  const { lang } = useLocale();
  return useCallback((key, vars) => say(lang, key, vars), [lang]);
}
