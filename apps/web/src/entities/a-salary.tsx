import { useDemo } from "../demo/state";
import { formatMonthName } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { GROUP_MONTH } from "./data";
import { ForeignMoney } from "./ForeignMoney";
import { NoRate } from "./money";
import { entityNow, entityPay } from "./pay";
import { MAIN_ENTITY } from "./types";
import { useWords } from "./words";
import { Card, SectionHeader } from "../ui/kit";
import s from "./overview.module.css";

/**
 * A read-only card: the salary file of this entity's month. It is
 * built for the entity's own establishment number; nothing is made or
 * sent from here, and nothing says any bank or authority took it.
 * The bank's count and total are the pay run's own file figures.
 */
export function SalaryCard(p: { id: string }) {
  const { data, state } = useDemo();
  const { lang } = useLocale();
  const say = useWords();
  const e = entityNow(state.entities, p.id);
  if (e === undefined) return null;
  const month = GROUP_MONTH;
  let people = 0;
  let total = 0n;
  let missing = false;
  if (p.id === MAIN_ENTITY) {
    const h = data.headline();
    people = h.sifPeople;
    total = BigInt(h.sifTotalFils);
  } else {
    try {
      const pay = entityPay(state.entities, p.id, month);
      people = pay.lines.length;
      total = pay.paid;
    } catch (x) {
      if (!(x instanceof NoRate)) throw x;
      missing = true;
    }
  }
  return (
    <Card as="section" informational ariaLabel={say("a.sf.title")}
      pad="md">
      <SectionHeader level={2} title={say("a.sf.title")} />
      <p>{say("a.sf.built", { est: e.wpsEstablishment })}</p>
      <dl className={s.facts}>
        <dt>{say("a.sf.month")}</dt>
        <dd>{formatMonthName(month, lang)}</dd>
        <dt>{say("a.sf.people")}</dt><dd>{missing ? "—" : people}</dd>
        <dt>{say("a.sf.total")}</dt>
        <dd>{missing ? say("a.sf.noRate")
          : <ForeignMoney minor={total} ccy={e.baseCcy} />}</dd>
      </dl>
      <p className={s.note}>{say("a.sf.note")}</p>
    </Card>
  );
}
