import { useLocale } from "../i18n/LocaleProvider";
import { lhref, Section } from "./bits";
import { rowsFor, tallyOf, expiringRows } from "./select";
import { useLearning } from "./store";
import s from "./learning.module.css";

/**
 * One row per person the viewer may see (the whole company for HR and
 * the General manager, the team for a manager): what they have in
 * date, what waits, what is overdue and what lapses within 90 days.
 * The name opens that person's learning page.
 */
export function TeamTable() {
  const { t, lang } = useLocale();
  const { view, viewer, ids } = useLearning();
  const people = view.people.filter((p) => ids.has(p.id) &&
    p.id !== viewer.me).sort((a, b) =>
    a.name[lang].localeCompare(b.name[lang]));
  return (
    <Section id="lo-team" title={t(viewer.role === "manager"
      ? "learning.teamTitle" : "learning.peopleTitle")}>
      {people.length === 0 ? <p className={s.muted}>
        {t("learning.teamNone")}</p> : (
        <div className={s.tableWrap}>
          <table className={s.table} data-testid="team-table">
            <caption className="visually-hidden">
              {t("learning.teamTitle")}</caption>
            <thead><tr>
              <th scope="col">{t("learning.colPerson")}</th>
              <th scope="col">{t("learning.colEnrolments")}</th>
              <th scope="col">{t("learning.colInDate")}</th>
              <th scope="col">{t("learning.colReview")}</th>
              <th scope="col">{t("learning.colOverdue")}</th>
              <th scope="col">{t("learning.colExpiring")}</th>
            </tr></thead>
            <tbody>
              {people.map((p) => {
                const rows = rowsFor(view, new Set([p.id]));
                const x = tallyOf(view, rows);
                return (
                  <tr key={p.id}>
                    <td><a href={lhref("person", p.id)}>
                      {p.name[lang]}</a></td>
                    <td>{x.total}</td><td>{x.valid}</td>
                    <td>{x.review}</td><td>{x.overdue}</td>
                    <td>{expiringRows(view, rows, 90).length}</td>
                  </tr>);
              })}
            </tbody>
          </table>
        </div>)}
    </Section>
  );
}
