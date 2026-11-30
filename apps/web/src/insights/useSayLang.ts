import { useLocale } from "../i18n/LocaleProvider";
import { useSay, type Say } from "./words";

/** The words and the language, for the small parts. */
export function useInsightsSay(): { say: Say; lang: "en" | "ar" } {
  const say = useSay();
  const { lang } = useLocale();
  return { say, lang };
}
