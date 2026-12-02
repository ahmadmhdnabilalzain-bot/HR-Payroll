import { useDemo } from "../demo/state";
import { hrefOf } from "../demo/route";
import { useLocale } from "../i18n/LocaleProvider";
import { Card } from "../ui/kit";
import { Money } from "../ui/Money";
import { rowsOf, totalsOf } from "./model";
import s from "./selpay.module.css";

/**
 * On the pay run: how many people are paid in part this month and the
 * total held for later. Nothing while no split is in force, so the
 * default story's pay run reads as before.
 */
export function SplitRunNote() {
  const { t } = useLocale();
  const { data, state } = useDemo();
  const rows = rowsOf(data, state).filter((r) => r.fits &&
    r.state !== "waiting");
  if (rows.length === 0) return null;
  return (
    <Card variant="flat" pad="sm" container>
      <p className={s.note} data-testid="selpay-run-note">
        {t("selpay.runNote", { n: rows.length })}{" "}
        <Money value={totalsOf(rows).held} size="sm" tween={false} />{" "}
        <a href={hrefOf("selpay")}>{t("selpay.runOpen")}</a>
      </p>
    </Card>
  );
}
