import { useLocale } from "../i18n/LocaleProvider";
import { Loading } from "../ui/templates";

/** The Suspense fallback of the Setup screens: the page's skeleton. */
export function SetupLoading() {
  const { t } = useLocale();
  return <Loading label={t("reports.loading")} />;
}
