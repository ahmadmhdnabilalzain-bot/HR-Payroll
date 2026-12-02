import { useLocale } from "../../i18n/LocaleProvider";
import { boomerangs, isListed, type OpenRole } from "./data";
import b from "../../ui/button.module.css";
import { Empty, PageHead } from "../../ui/templates";
import { canAlumni } from "./access";
import { Avatar, Card, SectionHeader } from "../../ui/kit";
import { css as s, dayText, NotAvailable, Notice, Strip } from "./parts";
import { useIntel } from "./useIntel";

/**
 * `#/intel/alumni`: people who left and agreed, at exit, to hear about
 * openings. Nobody is on the list without that consent, nobody is looked
 * up elsewhere, and a withdrawal removes the entry. When a role opens in
 * the recruiting data that matches an alumnus, the alert says why it
 * matches. The product sends nothing: HR makes the call or the message.
 */
export function AlumniPage() {
  const i = useIntel();
  const { t } = useLocale();
  if (!i.is.settings.flags.alumni || !canAlumni(i.viewer)) {
    return <NotAvailable />;
  }
  const listed = i.is.alumni.filter(isListed);
  const roles: OpenRole[] = i.d.moves.vacancies().filter((r) =>
    r.openingsLeft > 0).map((r) => ({ id: r.id, jobKey: r.jobKey,
    jobText: r.title, departmentId: r.departmentId }));
  const hits = boomerangs(i.is.alumni, roles);
  const name = (id: string): string => i.is.alumni.find((a) => a.id === id)
    ?.name ?? id;
  return (
    <section className={s.page} aria-labelledby="al-h">
      <PageHead id="al-h" title={t("swIntelPeople.alumniTitle")}
        state={hits.length > 0
          ? { word: t("swW2A.alumniStateMatches", { count: hits.length }),
            tone: "warning" }
          : { word: t("swW2A.alumniStateListed", { n: listed.length }) }}
        lede={t("swIntelPeople.alumniLede")}
        back={{ label: t("swIntelPeople.alumniBackHiring"),
          href: "#/people/moves/vacancies" }} />
      <Strip items={[[t("swIntelPeople.alumniStatOnList"), listed.length],
        [t("swIntelPeople.alumniStatWithdrawn"),
          i.is.alumni.length - listed.length],
        [t("swIntelPeople.alumniStatMatches"), hits.length]]} />
      <Card as="section" labelledBy="al-matches" informational>
        <SectionHeader level={2} id="al-matches"
          title={t("swIntelPeople.alumniMatchesHead")} />
        {hits.length === 0 ? <Empty compact
          title={t("swW2A.alumniEmptyTitle")}
          why={t("swW2A.alumniEmptyWhy")} /> : (
          <ul className={s.list}>
            {hits.map((h) => (
              <li key={`${h.alumnusId}-${h.roleId}`} className={s.item}>
                <Avatar id={h.alumnusId} name={name(h.alumnusId)} size={32} />
                <strong>{name(h.alumnusId)}</strong>
                <span>{roles.find((r) => r.id === h.roleId)?.jobText}</span>
                <span className={s.muted}>{h.reason}</span>
              </li>))}
          </ul>)}
      </Card>
      <Card as="section" labelledBy="al-list" container>
        <SectionHeader level={2} id="al-list"
          title={t("swIntelPeople.alumniListHead")} />
        <div className={s.tableWrap}>
          <table className={s.table}>
            <caption className="visually-hidden">
              {t("swIntelPeople.alumniCaption")}</caption>
            <thead><tr>
              <th scope="col">{t("swIntelPeople.alumniColName")}</th>
              <th scope="col">{t("swIntelPeople.alumniColLastRole")}</th>
              <th scope="col">{t("swIntelPeople.alumniColLeft")}</th>
              <th scope="col">{t("swIntelPeople.alumniColConsent")}</th>
              <th scope="col"><span className="visually-hidden">
                {t("swIntelPeople.alumniColAction")}</span></th>
            </tr></thead>
            <tbody>
              {listed.map((a) => (
                <tr key={a.id}>
                  <td><Avatar id={a.id} name={a.name} size={32} />
                    {a.name}</td>
                  <td>{a.lastJobText}</td>
                  <td>{dayText(a.leftOn)}</td>
                  <td>{t("swIntelPeople.alumniGiven", { date:
                    a.consent === null ? "" : dayText(a.consent.on) })}</td>
                  <td>
                    <button type="button" className={`${b.btn} ${b.secondary}`}
                      aria-label={t("swIntelPeople.alumniWithdrawAria",
                        { name: a.name })}
                      onClick={() => {
                        i.do({ type: "alumni-withdraw", id: a.id,
                          on: i.today });
                        i.audit("people.alumni-withdrawn", "Alumni list",
                          "An alumnus withdrew consent and was removed " +
                          "from the list.");
                      }}>{t("swIntelPeople.alumniWithdrawn")}</button>
                  </td>
                </tr>))}
            </tbody>
          </table>
        </div>
      </Card>
      <Notice title={t("swIntelPeople.alumniNoScrapeTitle")}>
        {t("swIntelPeople.alumniNoScrapeBody")}</Notice>
    </section>
  );
}
