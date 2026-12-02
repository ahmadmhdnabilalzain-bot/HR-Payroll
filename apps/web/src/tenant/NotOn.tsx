import { hrefOf } from "../demo/route";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { Card } from "../ui/kit";
import { PageHead } from "../ui/templates";
import t from "../ui/templates/templates.module.css";

/**
 * The page of a module the tenant has not switched on (spec 2.7 rule
 * 4): one screen, plain words, the way back. A route of a hidden module
 * lands here, never on a blank page.
 */
export function NotOn(p: { title: string }) {
  const { t: tr } = useLocale();
  return (
    <div className={t.page}>
      <PageHead title={tr("swMisc.tenantNotOn", { title: p.title })}
        lede={tr("swMisc.tenantNotOnLede")} />
      <Card container pad="md">
        <p>
          <a className={`${b.btn} ${b.secondary}`} href={hrefOf("home")}>
            {tr("swMisc.tenantGoHome")}</a>
        </p>
      </Card>
    </div>
  );
}
