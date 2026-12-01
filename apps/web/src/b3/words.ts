// NEEDS NATIVE REVIEW: the Arabic text here is authored by Claude, not
// yet confirmed by a native speaker.
import { useLocale } from "../i18n/LocaleProvider";
import type { Lang } from "../i18n/types";
import type { B3Feature } from "./mirror";

/** One string in both languages; `{name}` marks a placeholder. */
interface Pair { en: string; ar: string }
const p = (en: string, ar: string): Pair => ({ en, ar });

export const B3_WORDS = {
  title: p("Optional features", "ميزات اختيارية"),
  lede: p("Three optional features. Each one is off until you switch it " +
    "on. Nothing shows to anyone while it is off.",
  "ثلاث ميزات اختيارية. كل ميزة متوقفة حتى تفعّلها. لا يظهر شيء " +
    "لأحد وهي متوقفة."),
  readOnly: p("Only HR and the General manager can switch these on or " +
    "off.", "الموارد البشرية والمدير العام فقط يمكنهم التشغيل أو الإيقاف."),
  on: p("On", "مفعّل"),
  off: p("Off", "متوقف"),
  turnOn: p("Switch on", "تشغيل"),
  turnOff: p("Switch off", "إيقاف"),
  open: p("Open", "فتح"),
  demo: p("Demo connector", "موصّل تجريبي"),
} as const;

const F: Record<B3Feature, { title: Pair; what: Pair }> = {
  preboarding: {
    title: p("Pre-boarding", "ما قبل الالتحاق"),
    what: p("Joiners upload papers and fill in details before day one.",
      "ينشر المنضمون الأوراق ويملؤون البيانات قبل اليوم الأول."),
  },
  candidate: {
    title: p("Candidate portal", "بوابة المرشح"),
    what: p("Candidates see their status, interview times and offers " +
      "through a private link.",
    "يرى المرشحون حالتهم ومواعيد المقابلات والعروض عبر رابط خاص."),
  },
  benefits: {
    title: p("Benefits and perks", "المزايا والمنافع"),
    what: p("A catalogue of benefits, who is eligible, and a company " +
      "report.",
    "كتالوج المزايا والمؤهلين لها وتقرير الشركة."),
  },
};

export const featureTitle = (f: B3Feature, w: (x: Pair) => string): string =>
  w(F[f].title);

export const featureWhat = (f: B3Feature, w: (x: Pair) => string): string =>
  w(F[f].what);

export const pick = (x: Pair, lang: Lang): string =>
  lang === "ar" ? x.ar : x.en;

/** The words in the current language; `w(pair)` picks one. */
export function useB3Words(): (x: Pair) => string {
  const { lang } = useLocale();
  return (x: Pair) => pick(x, lang);
}
