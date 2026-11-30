// NEEDS NATIVE REVIEW: authored by Claude, not yet confirmed by a native
// speaker.
import type { RuleParam } from "./types";
import { sourceOf } from "../sources";

/**
 * Nationalities as they read after the word for "nationality" (feminine,
 * definite). Keys are the English adjective in lower case. Language
 * data with the convention status: a lookup, not law.
 */
const WORDS: Record<string, string> = {
  afghan: "الأفغانية",
  algerian: "الجزائرية",
  american: "الأمريكية",
  australian: "الأسترالية",
  bahraini: "البحرينية",
  bangladeshi: "البنغلاديشية",
  british: "البريطانية",
  canadian: "الكندية",
  chinese: "الصينية",
  egyptian: "المصرية",
  emirati: "الإماراتية",
  eritrean: "الإريترية",
  ethiopian: "الإثيوبية",
  filipino: "الفلبينية",
  french: "الفرنسية",
  german: "الألمانية",
  ghanaian: "الغانية",
  indian: "الهندية",
  indonesian: "الإندونيسية",
  iranian: "الإيرانية",
  iraqi: "العراقية",
  italian: "الإيطالية",
  jordanian: "الأردنية",
  kenyan: "الكينية",
  kuwaiti: "الكويتية",
  lebanese: "اللبنانية",
  libyan: "الليبية",
  malaysian: "الماليزية",
  moroccan: "المغربية",
  nepalese: "النيبالية",
  nepali: "النيبالية",
  nigerian: "النيجيرية",
  omani: "العمانية",
  pakistani: "الباكستانية",
  palestinian: "الفلسطينية",
  qatari: "القطرية",
  russian: "الروسية",
  saudi: "السعودية",
  somali: "الصومالية",
  spanish: "الإسبانية",
  "sri lankan": "السريلانكية",
  sudanese: "السودانية",
  syrian: "السورية",
  thai: "التايلاندية",
  tunisian: "التونسية",
  turkish: "التركية",
  ugandan: "الأوغندية",
  ukrainian: "الأوكرانية",
  vietnamese: "الفيتنامية",
  yemeni: "اليمنية",
};

export const NATIONALITY_PREFIX = "nationality.";

export const NATIONALITY_PARAMS: Record<string, RuleParam> =
  Object.fromEntries(Object.entries(WORDS).map(([k, v]) => [
    NATIONALITY_PREFIX + k,
    { value: v, status: "convention", source: sourceOf("ENGINE_CONVENTION") },
  ]));
