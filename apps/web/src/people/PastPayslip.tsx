import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { canSeePay } from "../demo/time-off";
import { formatMonth } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { Money } from "../ui/Money";
import { PageHead } from "../ui/templates";
import p from "./page.module.css";
import s from "./Payslip.module.css";

/**
 * A past month's payslip: what was paid for that month, from the
 * payroll history (gross and net). The line-by-line payslip is the
 * current month's; this page says so and opens it.
 */
export function PastPayslip(q: { id: string; month: string }) {
  const { lang, t } = useLocale();
  const { data, state } = useDemo();
  const x = data.people.person(q.id);
  if (x === null) return null;
  const row = data.home.payslips(q.id).find((m) => m.month === q.month);
  const month = formatMonth(q.month, lang);
  const slip = hrefOf("people", q.id, "payslip");
  return (
    <div className={`${p.page} ${p.headed}`}>
      <PageHead title={t("people.pastSlipTitle", { month })}
        lede={t("people.pastSlipLede")}
        crumbs={[
          { label: x.name[lang], href: hrefOf("people", q.id) },
          { label: t("people.payslipTitle", { month: formatMonth(
            data.headline().runMonth, lang) }), href: slip },
        ]} />
      {!canSeePay(data, state, q.id) ? (
        <p className={p.empty}>{t("people.payslipPrivate")}</p>
      ) : row === undefined ? (
        <p className={p.empty}>{t("people.noPayslip", { month })}</p>
      ) : (
        <article className={s.slip} aria-label={t("people.pastSlipTitle",
          { month })}>
          <dl className={s.netBlock}>
            <div className={s.total}>
              <dt>{t("people.gross")}</dt>
              <dd><Money value={row.grossFils} size="md" tween={false} />
              </dd>
            </div>
            <div className={s.total} data-strong="true">
              <dt>{t("people.net")}</dt>
              <dd><Money value={row.netFils} size="lg" tween={false} />
              </dd>
            </div>
          </dl>
          <p className={s.none}>{t("people.pastSlipPaid")}</p>
          <a className={`${b.btn} ${b.secondary}`} href={slip}>
            {t("people.openPayslip", { month: formatMonth(
              data.headline().runMonth, lang) })}
          </a>
        </article>
      )}
    </div>
  );
}
