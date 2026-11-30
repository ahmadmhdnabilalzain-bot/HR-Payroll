import { boomerangs, isListed, type OpenRole } from "./data";
import b from "../../ui/button.module.css";
import { Empty, PageHead } from "../../ui/templates";
import { canAlumni } from "./access";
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
      <PageHead id="al-h" title="Alumni"
        state={hits.length > 0
          ? { word: `${String(hits.length)} match${hits.length === 1 ? ""
            : "es"}`, tone: "warning" }
          : { word: `${String(listed.length)} listed` }}
        lede={"People who left and agreed to hear about openings. Nobody " +
          "is listed without consent given at exit."}
        back={{ label: "Hiring", href: "#/people/moves/vacancies" }} />
      <Strip items={[["On the list", listed.length],
        ["Withdrawn or never asked", i.is.alumni.length - listed.length],
        ["Matches with open roles", hits.length]]} />
      <div className={s.section}>
        <h2 className={s.h2}>Open roles that match</h2>
        {hits.length === 0 ? <Empty compact
          title="No open role matches anyone on the list"
          why="A match shows here when a role opens that fits." /> : (
          <ul className={s.list}>
            {hits.map((h) => (
              <li key={`${h.alumnusId}-${h.roleId}`} className={s.item}>
                <strong>{name(h.alumnusId)}</strong>
                <span>{roles.find((r) => r.id === h.roleId)?.jobText}</span>
                <span className={s.muted}>{h.reason}</span>
              </li>))}
          </ul>)}
      </div>
      <div className={s.section}>
        <h2 className={s.h2}>The list</h2>
        <div className={s.tableWrap}>
          <table className={s.table}>
            <caption className="visually-hidden">Alumni</caption>
            <thead><tr><th scope="col">Name</th><th scope="col">Last role
            </th><th scope="col">Left</th><th scope="col">Consent</th>
            <th scope="col"><span className="visually-hidden">Action
            </span></th></tr></thead>
            <tbody>
              {listed.map((a) => (
                <tr key={a.id}>
                  <td>{a.name}</td><td>{a.lastJobText}</td>
                  <td>{dayText(a.leftOn)}</td>
                  <td>Given {a.consent === null ? "" : dayText(
                    a.consent.on)}</td>
                  <td>
                    <button type="button" className={`${b.btn} ${b.secondary}`}
                      aria-label={`Record that ${a.name} withdrew consent`}
                      onClick={() => {
                        i.do({ type: "alumni-withdraw", id: a.id,
                          on: i.today });
                        i.audit("people.alumni-withdrawn", "Alumni list",
                          "An alumnus withdrew consent and was removed " +
                          "from the list.");
                      }}>Withdrawn</button>
                  </td>
                </tr>))}
            </tbody>
          </table>
        </div>
      </div>
      <Notice title="No scraping">Only people who agreed at exit are here.
        The company does not look anyone up on other sites.</Notice>
    </section>
  );
}
