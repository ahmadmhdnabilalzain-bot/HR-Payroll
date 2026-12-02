import { Card, SectionHeader } from "../../ui/kit";
import { PageHead } from "../../ui/templates";
import t from "../../ui/templates/templates.module.css";
import { personView } from "./model";
import { href, ReadyChip } from "./parts";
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
      <Card as="section" container pad="md" className={s.section}>
        <SectionHeader title={say("successors")} />
        {v.successorOf.length === 0
          ? <p className={s.muted}>{say("noRolesFor")}</p> : (
            <ul className={s.list}>
              {v.successorOf.map((x) => (
                <li key={x.jobKey} className={s.row}>
                  <a className={`${s.link} ${s.head}`}
                    href={href("role", x.jobKey)}>{o.title(x.jobKey)}</a>
                  <ReadyChip say={say} r={x.readiness} ext={o.ext} />
                  {o.ext && <span className={s.muted}>{say("actionLine", {
                    what: x.action ?? "", date: o.day(x.due ?? "") })}
                  </span>}
                </li>))}
            </ul>)}
      </Card>
      <Card as="section" container pad="md" className={s.section}>
        <SectionHeader title={say("poolsTitle")} />
        {v.pools.length === 0
          ? <p className={s.muted}>{say("noPoolsFor")}</p> : (
            <ul className={s.list}>
              {v.pools.map(({ pool }) => (
                <li key={pool.id} className={s.row}>
                  <a className={`${s.link} ${s.head}`}
                    href={href("pool", pool.id)}>{pool.name}</a>
                </li>))}
            </ul>)}
      </Card>
    </div>
  );
}
