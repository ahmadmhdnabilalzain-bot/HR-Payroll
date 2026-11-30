import { hrefOf } from "../demo/route";
import { useLocale } from "../i18n/LocaleProvider";
import { PageHead } from "../ui/templates";
import s from "../asks/asks.module.css";

/**
 * A page that is not there, or not for this role. Both say the same, so
 * a typed link tells a stranger nothing.
 */
export function Unavailable(p: { back?: { label: string; href: string } }) {
  const { t } = useLocale();
  return (
    <div className={`${s.page} ${s.frame}`}>
      <PageHead title={t("mailmerge.unavailable")}
        lede={t("mailmerge.unavailableText")}
        back={p.back ?? { label: t("mailmerge.home"),
          href: hrefOf("home") }} />
    </div>
  );
}
