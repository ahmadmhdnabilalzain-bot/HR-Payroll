import { CheckPage } from "./CheckPage";
import { useRunFlow } from "./useRunFlow";
import s from "../PayRun.module.css";

/** `#/pay-run/check`: the Finance step, for the seats that may see it. */
export function CheckView() {
  const { v, say } = useRunFlow();
  if (v.seat === null) {
    return (
      <div className={s.page}>
        <section className={s.step}>
          <h1 className={s.stepTitle}>{say("na.title")}</h1>
          <p className={s.stepSub}>{say("na.body")}</p>
        </section>
      </div>
    );
  }
  return <div className={s.page}><CheckPage /></div>;
}
