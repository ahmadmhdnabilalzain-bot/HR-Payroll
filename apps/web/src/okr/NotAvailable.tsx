import { hrefOf } from "../demo/route";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { PageHead } from "../ui/templates";
import { okrHref } from "./parts";
import tpl from "../ui/templates/templates.module.css";

/**
 * A page that does not exist, or that this person may not open. It
 * says the same thing for both, so a hand-typed link to someone's
 * personal objective tells a stranger nothing.
 */
export function NotAvailable() {
  const { t } = useLocale();
  return (
    <section className={tpl.page} aria-labelledby="okr-na">
      <PageHead id="okr-na" title={t("swOkrOps.okrNaTitle")}
        lede={t("swOkrOps.okrNaLede")}
        back={{ label: t("swOkrOps.okrHome"), href: hrefOf("home") }} />
      <p><a className={`${b.btn} ${b.secondary}`} href={okrHref()}>
        {t("swOkrOps.okrNaGo")}</a></p>
    </section>
  );
}
