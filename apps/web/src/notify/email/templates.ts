// NEEDS NATIVE REVIEW: the Arabic copy is authored by Claude.
/**
 * The e-mail templates of the Demo mailbox (PLT-007). Each kind
 * declares the only parameters it takes; none may carry an amount.
 * Wording: sign off, book, decline (never the word the owner bans).
 * Meaning mirrors packages/api/src/channels (payslip-available,
 * leave-decided, approval-pending): a link, never a figure.
 */
export type EmailKind =
  | "payslip-ready"
  | "leave-booked"
  | "leave-declined"
  | "decision-request"
  | "expiring-papers"
  | "test-notice";

/** Every mail template: the company kinds plus the digest mail. */
export type MailKind = EmailKind | "daily-digest";

export interface Copy {
  subject: string;
  body: string;
}

export interface EmailTemplate {
  kind: MailKind;
  /** The only parameters the template takes, in order. */
  params: readonly string[];
  en: Copy;
  ar: Copy;
  /** Sample values for the preview on the Setup page. */
  sample: Readonly<Record<string, string>>;
}

export const EMAIL_KINDS: readonly EmailKind[] = ["payslip-ready",
  "leave-booked", "leave-declined", "decision-request",
  "expiring-papers", "test-notice"];

/**
 * The digest mail: one message that counts a person's held notices. It
 * is not a company kind, so it has no switch of its own.
 */
export const DIGEST_KIND = "daily-digest" as const;

/**
 * Required notices need the person's action. They cannot be switched
 * off by the person, and quiet hours and the digest never hold them.
 */
export const ESSENTIAL_KINDS: readonly EmailKind[] = ["decision-request",
  "expiring-papers"];

export const isEssential = (k: EmailKind): boolean =>
  ESSENTIAL_KINDS.includes(k);

/**
 * The Unsubscribe button is offered for a non-required company kind only;
 * a required notice and the digest never carry it.
 */
export const unsubscribeOffered = (k: MailKind): boolean =>
  k !== DIGEST_KIND && !isEssential(k);

/** The hash route each mail links back to, when it has no `link`. */
export const DEFAULT_LINK: Readonly<Record<MailKind, string>> = {
  "payslip-ready": "#/me/payslips",
  "leave-booked": "#/time-off",
  "leave-declined": "#/time-off",
  "decision-request": "#/time-off",
  "expiring-papers": "#/notify-email/mine",
  "test-notice": "#/notify-email/mine",
  "daily-digest": "#/notify-email/mailbox",
};

export const TEMPLATES: Readonly<Record<MailKind, EmailTemplate>> = {
  "payslip-ready": {
    kind: "payslip-ready", params: ["name", "month", "link"],
    en: { subject: "Your {month} payslip is ready",
      body: "Hello {name},\n\nYour payslip for {month} is ready. " +
        "Open it here: {link}\n\nNo figures are written in this " +
        "message." },
    ar: { subject: "قسيمة راتبك لشهر {month} جاهزة",
      body: "مرحباً {name}،\n\nقسيمة راتبك لشهر {month} جاهزة. " +
        "افتحها من هنا: {link}\n\nلا تُكتب أي أرقام في هذه الرسالة." },
    sample: { name: "Layla", month: "October 2026",
      link: "#/me/payslips" },
  },
  "leave-booked": {
    kind: "leave-booked", params: ["name", "from", "to"],
    en: { subject: "Your leave is booked",
      body: "Hello {name},\n\nYour leave from {from} to {to} is " +
        "booked." },
    ar: { subject: "تم حجز إجازتك",
      body: "مرحباً {name}،\n\nتم حجز إجازتك من {from} إلى {to}." },
    sample: { name: "Layla", from: "2026-12-14", to: "2026-12-18" },
  },
  "leave-declined": {
    kind: "leave-declined", params: ["name", "from", "to"],
    en: { subject: "Your leave request was declined",
      body: "Hello {name},\n\nYour leave request from {from} to {to} " +
        "was declined. Talk to your manager if you want to ask for " +
        "other dates." },
    ar: { subject: "تم رفض طلب إجازتك",
      body: "مرحباً {name}،\n\nتم رفض طلب إجازتك من {from} إلى {to}. " +
        "تحدث مع مديرك إذا أردت طلب تواريخ أخرى." },
    sample: { name: "Layla", from: "2026-12-14", to: "2026-12-18" },
  },
  "decision-request": {
    kind: "decision-request", params: ["name", "what", "link"],
    en: { subject: "A decision is waiting for you",
      body: "Hello {name},\n\n{what} is waiting for you. You can sign " +
        "off or decline it here: {link}" },
    ar: { subject: "قرار بانتظارك",
      body: "مرحباً {name}،\n\n{what} بانتظارك. يمكنك اعتماده أو " +
        "رفضه من هنا: {link}" },
    sample: { name: "Omar", what: "A leave request",
      link: "#/time-off" },
  },
  "expiring-papers": {
    kind: "expiring-papers", params: ["name", "paper", "date"],
    en: { subject: "A paper is about to expire",
      body: "Hello {name},\n\nYour {paper} expires on {date}. Please " +
        "send HR the renewed copy." },
    ar: { subject: "مستند يقترب من الانتهاء",
      body: "مرحباً {name}،\n\nينتهي {paper} الخاص بك في {date}. " +
        "يرجى إرسال النسخة المجددة إلى الموارد البشرية." },
    sample: { name: "Layla", paper: "residence visa",
      date: "2027-01-20" },
  },
  "test-notice": {
    kind: "test-notice", params: ["name"],
    en: { subject: "A test message from the Demo mailbox",
      body: "Hello {name},\n\nThis is a test. Nothing was sent to a " +
        "real address." },
    ar: { subject: "رسالة تجريبية من صندوق البريد التجريبي",
      body: "مرحباً {name}،\n\nهذه رسالة تجريبية. لم يُرسل شيء إلى " +
        "عنوان حقيقي." },
    sample: { name: "Layla" },
  },
  "daily-digest": {
    kind: "daily-digest", params: ["name", "count", "link"],
    en: { subject: "Your notices for today",
      body: "Hello {name},\n\n{count} notices were collected for you " +
        "today. Open your mailbox here: {link}\n\nNo figures are " +
        "written in this message." },
    ar: { subject: "إشعاراتك لهذا اليوم",
      body: "مرحباً {name}،\n\nجُمعت لك {count} إشعارات اليوم. افتح " +
        "صندوق بريدك من هنا: {link}\n\nلا تُكتب أي أرقام في هذه الرسالة." },
    sample: { name: "Layla", count: "3", link: "#/notify-email/mailbox" },
  },
};

/** Words that make a parameter name read as money. */
export const MONEY_NAME =
  /amount|salary|pay(?!slip)|net|gross|total|price|fee|sum|aed|money|bonus/i;

/** A value that looks like money or a protected number. */
export function looksLikeMoney(v: string): boolean {
  return /^\d[\d,]*\.\d{2}$/.test(v.trim()) ||
    /\b(aed|usd|dhs?)\b/i.test(v) || /\d\s?(aed|dhs?)\b/i.test(v) ||
    /د\.إ|درهم/.test(v) || /AE\d{2}/i.test(v) || /\d{14}/.test(v);
}

export const placeholdersOf = (text: string): string[] =>
  [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]!).sort();

export function fill(text: string, p: Readonly<Record<string, string>>)
  : string {
  return text.replace(/\{(\w+)\}/g, (all, k: string) => p[k] ?? all);
}
