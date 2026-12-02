import { PageHead } from "../ui/templates";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { Outside } from "../shell/Outside";
import { activeOf } from "./a-active";
import { ProfileForm } from "./a-letterhead";
import { SalaryCard } from "./a-salary";
import { accessOf } from "./access";
import { ENTITIES, GROUP_MONTH } from "./data";
import { cutOffDate, entityNow, members } from "./pay";
import { ALL, MAIN_ENTITY, type Entity } from "./types";
import { useWords } from "./words";
import { Card, SectionHeader } from "../ui/kit";
import s from "./overview.module.css";

/**
 * `#/entities/profile[/<id>]`: one company's profile: licence,
 * authority, base currency (fixed once a journal is posted), pay
 * calendar, salary file establishment, cost centres and the
 * letterhead. HR and the General manager edit the calendar and the
 * letterhead; saved edits show at once (entityNow).
 */
export function Profile(p: { id?: string | undefined }) {
  const { state } = useDemo();
  const { lang } = useLocale();
  const say = useWords();
  const acc = accessOf(state);
  const act = activeOf(state.entities.active, acc.consolidated, acc.scope);
  const id = p.id ?? (act === ALL ? MAIN_ENTITY : act);
  const e = entityNow(state.entities, id);
  if (e === undefined) return <Outside missing />;
  return (
    <section className={s.page}>
      <PageHead title={say("a.pf.title")} />
      <nav aria-label={say("a.pf.pick")}>
        <ul className={s.picker}>
          {ENTITIES.map((x) => (
            <li key={x.id}><a className={s.link}
              href={hrefOf("entities", "profile", x.id)}
              aria-current={x.id === id ? "page" : undefined}>
              {x.name[lang]}</a></li>
          ))}
        </ul>
      </nav>
      <Card as="section" informational ariaLabel={e.name[lang]} pad="md">
        <SectionHeader level={2} title={e.name[lang]} />
        <dl className={s.facts}>
          <dt>{say("a.pf.licence")}</dt><dd>{e.licence}</dd>
          <dt>{say("a.pf.authority")}</dt><dd>{e.authority[lang]}</dd>
          <dt>{say("a.pf.baseCcy")}</dt>
          <dd><span className={s.chip}>{e.baseCcy}</span>{" "}
            <span className={s.note}>{say("a.pf.baseFixed")}</span></dd>
          <dt>{say("a.pf.wps")}</dt><dd>{e.wpsEstablishment}</dd>
          <dt>{say("a.pf.bank")}</dt><dd>{e.bank}</dd>
        </dl>
      </Card>
      <Centres e={e} />
      <SalaryCard id={id} />
      <ProfileForm key={id} e={e} />
    </section>
  );
}

/** Cost centres with the people in each on the cut-off date. The bank's
 * own people are counted in the pay run, not by centre here. */
function Centres(p: { e: Entity }) {
  const { state } = useDemo();
  const { lang } = useLocale();
  const say = useWords();
  const bank = p.e.id === MAIN_ENTITY;
  const at = bank ? [] : members(state.entities, p.e.id,
    cutOffDate(GROUP_MONTH, p.e.calendar));
  return (
    <Card as="section" informational ariaLabel={say("a.pf.centres")}
      pad="md">
      <SectionHeader level={2} title={say("a.pf.centres")} />
      <table className={s.table}>
        <thead><tr><th scope="col">{say("a.pf.centre")}</th>
          <th scope="col" className={s.num}>{say("a.ov.headcount")}</th>
        </tr></thead>
        <tbody>
          {p.e.costCentres.map((c) => (
            <tr key={c.code}>
              <th scope="row">{c.code} {"·"} {c.name[lang]}</th>
              <td className={s.num}>{bank ? "—"
                : at.filter((m) => m.costCentre === c.code).length}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {bank && <p className={s.note}>{say("a.pf.bankCentres")}</p>}
    </Card>
  );
}
