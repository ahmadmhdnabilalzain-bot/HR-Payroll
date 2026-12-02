import { useLocale } from "../../i18n/LocaleProvider";

/**
 * The reason a request was declined with, for the person who asked and
 * for the decider and HR on the item. Shows nothing when there is no
 * reason (a seeded decline has none, and none is invented).
 */
export function DeclineReason(p: { reason: string | null;
  className?: string | undefined }) {
  const { t } = useLocale();
  if (p.reason === null) return null;
  return (
    <p className={p.className}>{t("decline.reasonShown",
      { reason: p.reason })}</p>
  );
}
