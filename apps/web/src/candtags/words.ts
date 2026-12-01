// NEEDS NATIVE REVIEW: the Arabic wording is authored by Claude.
import type { Lang } from "../i18n/types";

/**
 * Every word of the candidate tags screen and the tag section, English
 * then Arabic, one pair per key. Decisions read "sign off", "decline"
 * or "book", never the banned approval word. Nothing here claims a rule of a
 * regulator or that an authority accepted anything.
 */
type Pair = readonly [string, string];

export const WORDS = {
  "title": ["Candidate tags", "وسوم المرشحين"],
  "lede": ["Tags group candidates. You see only the candidates you may " +
    "open. HR adds and removes the tags.", "تجمع الوسوم المرشحين. ترى " +
    "فقط المرشحين الذين يحق لك فتحهم. تضيف الموارد البشرية الوسوم وتزيلها."],
  "back": ["Back to recruiting", "العودة إلى الاستقطاب"],
  "search.label": ["Search by name or tag", "ابحث بالاسم أو الوسم"],
  "stage.label": ["Stage", "المرحلة"],
  "stage.any": ["Any stage", "أي مرحلة"],
  "tags.title": ["Tags in use", "الوسوم المستخدمة"],
  "tags.none": ["No candidate has a tag yet. HR adds tags from a " +
    "candidate's page.", "لا يملك أي مرشح وسماً بعد. تضيف الموارد البشرية " +
    "الوسوم من صفحة المرشح."],
  "tags.count": ["{tag} ({n})", "{tag} ({n})"],
  "count.shown": ["Showing {n} of {all} candidates you may open.",
    "يعرض {n} من أصل {all} مرشحاً يحق لك فتحهم."],
  "list.title": ["Candidates", "المرشحين"],
  "list.none": ["No candidate matches. Clear the search or a tag.",
    "لا يوجد مرشح مطابق. امسح البحث أو أحد الوسوم."],
  "clear": ["Clear the search and tags", "امسح البحث والوسوم"],
  "save.title": ["Save this search", "احفظ هذا البحث"],
  "save.name": ["Name for the search", "اسم البحث"],
  "save.help": ["Two to 40 characters. A search needs a text, a tag or " +
    "a stage.", "من حرفين إلى 40 حرفاً. يحتاج البحث إلى نص أو وسم أو مرحلة."],
  "save.button": ["Save search", "احفظ البحث"],
  "save.full": ["You have {max} saved searches. Delete one to save " +
    "another.", "لديك {max} بحثاً محفوظاً. احذف واحداً لتحفظ آخر."],
  "saved.title": ["Saved searches", "البحوث المحفوظة"],
  "saved.none": ["No saved searches yet.", "لا توجد بحوث محفوظة بعد."],
  "saved.open": ["Open", "افتح"],
  "saved.delete": ["Delete", "احذف"],
  "crit.text": ["Text: {text}", "النص: {text}"],
  "crit.tags": ["Tags: {tags}", "الوسوم: {tags}"],
  "crit.stage": ["Stage: {stage}", "المرحلة: {stage}"],
  "changes.search": ["Your changes to saved searches",
    "تغييراتك على البحوث المحفوظة"],
  "changes.tags": ["Changes to this candidate's tags",
    "التغييرات على وسوم هذا المرشح"],
  "changes.none": ["No changes yet.", "لا توجد تغييرات بعد."],
  "entry.added": ["Added the tag {tag}", "أُضيف الوسم {tag}"],
  "entry.removed": ["Removed the tag {tag}", "أُزيل الوسم {tag}"],
  "entry.saved": ["Saved the search {name}", "حُفظ البحث {name}"],
  "entry.deleted": ["Deleted the search {name}", "حُذف البحث {name}"],
  "entry.undone": ["taken back", "تم التراجع عنه"],
  "undo": ["Undo", "تراجع"],
  "toast.added": ["Added the tag {tag}.", "أُضيف الوسم {tag}."],
  "toast.removed": ["Removed the tag {tag}.", "أُزيل الوسم {tag}."],
  "toast.saved": ["Saved the search {name}.", "حُفظ البحث {name}."],
  "toast.deleted": ["Deleted the search {name}.", "حُذف البحث {name}."],
  "panel.title": ["Tags", "الوسوم"],
  "panel.none": ["No tags on this candidate.",
    "لا توجد وسوم على هذا المرشح."],
  "panel.readOnly": ["HR adds and removes tags. You can read them here.",
    "تضيف الموارد البشرية الوسوم وتزيلها. يمكنك قراءتها هنا."],
  "panel.add": ["Add a tag", "أضف وسماً"],
  "panel.addButton": ["Add tag", "أضف الوسم"],
  "panel.help": ["Two to 24 characters. Up to 10 tags. Capital letters " +
    "do not matter.", "من حرفين إلى 24 حرفاً. حتى 10 وسوم. لا يهم حجم الأحرف."],
  "panel.remove": ["Remove", "أزِل"],
  "panel.removeAria": ["Remove the tag {tag}", "أزِل الوسم {tag}"],
  "err.length": ["A tag needs 2 to 24 characters.",
    "يحتاج الوسم إلى 2 إلى 24 حرفاً."],
  "err.duplicate": ["This candidate already has that tag.",
    "هذا المرشح يحمل هذا الوسم بالفعل."],
  "err.max": ["A candidate can have up to 10 tags.",
    "يمكن أن يحمل المرشح 10 وسوم كحد أقصى."],
} as const satisfies Record<string, Pair>;

export type WordKey = keyof typeof WORDS;
type Vars = Record<string, string | number>;
export type Say = (key: WordKey, vars?: Vars) => string;

const fill = (text: string, v: Vars): string =>
  text.replace(/\{(\w+)\}/g, (all, name: string) =>
    v[name] === undefined ? all : String(v[name]));

export const sayIn = (lang: Lang): Say => (key, vars = {}) =>
  fill(WORDS[key][lang === "ar" ? 1 : 0], vars);
