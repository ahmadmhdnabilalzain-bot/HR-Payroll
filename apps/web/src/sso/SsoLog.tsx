import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { Empty } from "../ui/templates";
import { ACCOUNT_KEY, REASON_KEY } from "./labels";
import s from "./sso.module.css";

/** The sign-in log, newest first: every attempt, never edited. */
export function SsoLog() {
  const { data, state } = useDemo();
  const { t, lang } = useLocale();
  const rows = [...state.sso.log].reverse();
  if (rows.length === 0) {
    return <Empty compact title={t("sso.logEmpty")} />;
  }
  return (
    <div className={s.tableWrap} tabIndex={0} role="region"
      aria-label={t("sso.log")}>
      <table className={s.table}>
        <caption className={s.muted}>{t("sso.log")}</caption>
        <thead><tr>
          <th scope="col">{t("sso.colWhen")}</th>
          <th scope="col">{t("sso.colAccount")}</th>
          <th scope="col">{t("sso.colOutcome")}</th>
          <th scope="col">{t("sso.colReason")}</th>
          <th scope="col">{t("sso.colPerson")}</th>
        </tr></thead>
        <tbody>
          {rows.map((r) => {
            const who = r.personId === null ? ""
              : data.people.person(r.personId)?.name[lang] ?? "";
            return (
              <tr key={r.seq}>
                <td>{r.on}</td>
                <td>{t(ACCOUNT_KEY[r.account])}</td>
                <td>{r.outcome === "allowed" ? t("sso.outAllowed")
                  : t("sso.outRefused")}</td>
                <td>{r.reason === null ? "" : t(REASON_KEY[r.reason])}</td>
                <td>{who}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
