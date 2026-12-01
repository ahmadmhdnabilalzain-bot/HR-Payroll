import { PageHead } from "../../ui/templates";
import t from "../../ui/templates/templates.module.css";
import { personView } from "./model";
import { href, readWord } from "./parts";
import { useSucc } from "./use";
import s from "./succession.module.css";

/** `#/talent-succession/person/<id>`: the roles a person would fill. */
export function PersonPage(p: { id: string }) {
  const o = useSucc();
  const { say } = o;
  const known = o.data.people.person(p.id) !== null;
  const v = personView(o.view, p.id);
  return (
    <div className={`${t.page} ${s.page}`}>
      <PageHead title={say("personTitle", { name: known ? o.name(p.id)
        : p.id })} lede={say("personLede")}
      back={{ label: say("title"), href: href("map") }} />
      <section className={s.section}>
        <h2 className={s.h2}>{say("successors")}</h2>
        {v.successorOf.length === 0
          ? <p className={s.muted}>{say("noRolesFor")}</p> : (
            <ul className={s.list}>
              {v.successorOf.map((x) => (
                <li key={x.jobKey} className={s.row}>
                  <a className={`${s.link} ${s.head}`}
                    href={href("role", x.jobKey)}>{o.title(x.jobKey)}</a>
                  <span>{readWord(say, x.readiness, o.ext)}</span>
                  {o.ext && <span className={s.muted}>{say("actionLine", {
                    what: x.action ?? "", date: o.day(x.due ?? "") })}
                  </span>}
                </li>))}
            </ul>)}
      </section>
      <section className={s.section}>
        <h2 className={s.h2}>{say("poolsTitle")}</h2>
        {v.pools.length === 0
          ? <p className={s.muted}>{say("noPoolsFor")}</p> : (
            <ul className={s.list}>
              {v.pools.map(({ pool }) => (
                <li key={pool.id} className={s.row}>
                  <a className={`${s.link} ${s.head}`}
                    href={href("pool", pool.id)}>{pool.name}</a>
                </li>))}
            </ul>)}
      </section>
    </div>
  );
}
