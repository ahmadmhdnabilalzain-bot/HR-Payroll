import { Explainable } from "../components/explain";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { Money } from "../ui/Money";
import { Avatar, Card } from "../ui/kit";
import { PageHead } from "../ui/templates";
import tp from "../ui/templates/templates.module.css";
import { availableExplain } from "./explain";
import { atPositionOf, atVisible } from "./logic";
import { Guard, useDay } from "./Parts";
import { useW } from "./words";
import s from "./airticket.module.css";

/** The team or HR register: each person's balance, masked by Hide
 * amounts, IT sees none (the guard). */
export function Register() {
  const w = useW();
  const day = useDay();
  const { data, state } = useDemo();
  const rows = atVisible(data, state).flatMap((id) => {
    const pos = atPositionOf(data, state, id);
    const person = data.people.person(id);
    return pos === null || person === null ? []
      : [{ id, person, pos }];
  });
  return (
    <Guard title={w("regTitle")}>
      <div className={tp.page}>
        <PageHead title={w("regTitle")} lede={w("regLede")} />
        {rows.length === 0 ? <p className={s.muted}>{w("noPeople")}</p>
          : <ul className={s.list}>{rows.map((r) => (
            <Card as="li" key={r.id} pad="md" container
              className={s.row}>
              <span className={s.person}>
                <Avatar id={r.id} name={r.person.name.en} size={32} />
                <span className={s.cell}>
                  <a className={s.name}
                    href={hrefOf("airticket", "person", r.id)}>
                    {r.person.name.en}</a>
                  <span className={s.muted}>{r.pos.terms.route}</span>
                </span>
              </span>
              <span className={s.cell}>
                <span className={s.label}>{w("colBalance")}</span>
                <Explainable explanation={availableExplain(w,
                  r.person.name.en, r.id, r.pos)}>
                  <Money value={r.pos.balance.available} size="md" />
                </Explainable>
              </span>
              <span className={s.cell}>
                <span className={s.label}>{w("colNext")}</span>
                <span>{day(r.pos.nextDue)}</span>
              </span>
            </Card>))}</ul>}
      </div>
    </Guard>
  );
}
