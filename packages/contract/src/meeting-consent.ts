import { z } from "zod";
import { Id, Timestamp } from "./primitives";

/**
 * Task 5. Consent is the only basis (PDPL Art 4 has no legitimate
 * interests; Art 1 names voice): per person and per purpose,
 * provable, specific and withdrawable (Art 6(1)). Saying no never
 * blocks joining (Ruling 3).
 */
export const ConsentPurpose = z.enum(["record", "transcribe", "summarise"]);
export type ConsentPurpose = z.infer<typeof ConsentPurpose>;

export const CONSENT_NOTICE_VERSION = "meetings-consent-v1";

/**
 * The notice shown before anyone agrees. Arabic is a draft (NEEDS
 * NATIVE REVIEW): it is never shown while `arReviewed` is false; the
 * English copy is shown instead (Ruling 25).
 */
export const CONSENT_NOTICE = {
  version: CONSENT_NOTICE_VERSION,
  arReviewed: false,
  en: {
    heading: "Recording this meeting",
    intro: "This meeting can be recorded only if everyone in it agrees. " +
      "Your voice is personal data. You can say no and still join.",
    purposes: {
      record: "Record the audio of this meeting. Video and screens are " +
        "never recorded.",
      transcribe: "Turn the recording into a written transcript using our " +
        "transcription provider.",
      summarise: "Use our language-model provider to draft meeting notes " +
        "and proposed action items from the transcript. A person must " +
        "confirm every action item before it becomes a task.",
    },
    withdraw: "You can withdraw at any time. If you withdraw consent to " +
      "recording, recording stops and this meeting's recording and " +
      "everything made from it are deleted for everyone.",
    retention: "Your company keeps recordings and transcripts for {days} " +
      "days, then deletes them.",
  },
  ar: {
    heading: "تسجيل هذا الاجتماع",
    intro: "لا يمكن تسجيل هذا الاجتماع إلا إذا وافق جميع الحاضرين. صوتك " +
      "من بياناتك الشخصية. يمكنك الرفض والانضمام مع ذلك.",
    purposes: {
      record: "تسجيل صوت هذا الاجتماع. لا يتم تسجيل الفيديو أو الشاشات " +
        "أبدًا.",
      transcribe: "تحويل التسجيل إلى نص مكتوب عبر مزود التفريغ النصي لدينا.",
      summarise: "استخدام مزود النموذج اللغوي لدينا لإعداد مسودة ملاحظات " +
        "ومهام مقترحة من النص. يجب أن يؤكد شخص كل مهمة قبل أن تصبح مهمة " +
        "فعلية.",
    },
    withdraw: "يمكنك سحب موافقتك في أي وقت. إذا سحبت موافقتك على التسجيل " +
      "يتوقف التسجيل ويُحذف تسجيل هذا الاجتماع وكل ما نتج عنه للجميع.",
    retention: "تحتفظ شركتك بالتسجيلات والنصوص لمدة {days} يومًا ثم " +
      "تحذفها.",
  },
} as const;

/** Shown in the room while a recording is starting or running. */
export const RECORDING_BANNER = {
  en: "Recording. Everyone here agreed to be recorded. Audio only.",
  ar: "جارٍ التسجيل. وافق جميع الحاضرين على التسجيل. الصوت فقط.",
  arReviewed: false,
} as const;

const Copy = z.object({ heading: z.string(), intro: z.string(),
  purposes: z.object({ record: z.string(), transcribe: z.string(),
    summarise: z.string() }),
  withdraw: z.string(), retention: z.string() });

export const ConsentNotice = z.object({ version: z.string(),
  arReviewed: z.literal(false), en: Copy, ar: Copy });

const Purposes = z.object({ record: z.boolean(), transcribe: z.boolean(),
  summarise: z.boolean() });

export const MyConsent = z.object({
  meetingId: Id,
  noticeVersion: z.string(),
  purposes: Purposes,
  updatedAt: Timestamp.nullable(),
  notice: ConsentNotice,
  /** Null while the company has chosen none (nothing can record). */
  retentionDays: z.number().int().min(1).nullable(),
});
export type MyConsent = z.infer<typeof MyConsent>;

/** Later purposes need the earlier ones (path `["purposes"]`). */
export const ConsentUpdate = z.object({
  noticeVersion: z.string().min(1).max(40),
  purposes: Purposes,
}).refine((b) => (!b.purposes.transcribe || b.purposes.record) &&
  (!b.purposes.summarise || b.purposes.transcribe),
{ path: ["purposes"], message: "transcribe needs record and summarise " +
  "needs transcribe" });
export type ConsentUpdate = z.infer<typeof ConsentUpdate>;
