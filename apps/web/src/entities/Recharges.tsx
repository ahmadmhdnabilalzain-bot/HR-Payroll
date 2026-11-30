import { Page } from "./c-bits";
import { RechargeForm } from "./c-RechargeForm";
import { RechargeList } from "./c-RechargeList";
import { useC } from "./c-use";
import s from "./moves.module.css";

/**
 * `#/entities/recharges`: intercompany recharges, each posted as a PAIR
 * of journals (one per entity, in its own base currency). The Finance
 * seats, HR and the General manager post; other seats read.
 */
export function Recharges() {
  const c = useC();
  return (
    <Page title={c.say("c.r.title")}>
      <p className={s.muted}>{c.say("c.r.lede")}</p>
      <RechargeForm c={c} />
      <RechargeList c={c} />
    </Page>
  );
}
