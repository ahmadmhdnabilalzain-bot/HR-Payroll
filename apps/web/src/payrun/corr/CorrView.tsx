import { CorrForm } from "./CorrForm";
import { CorrList } from "./CorrList";
import { CorrPage } from "./CorrPage";
import { useCorr } from "./useCorr";
import s from "../PayRun.module.css";

/**
 * `#/pay-run/run-corrections`: the corrections to the run, one page to
 * prepare a new one (`/new`) and one for each correction (`/<id>`).
 * HR and the General Manager, and the Finance seat that signs a step.
 */
export function CorrView(p: { rest: string[] }) {
  const { v, say } = useCorr();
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
  const id = p.rest[1];
  return (
    <div className={s.page}>
      {id === undefined ? <CorrList />
        : id === "new" ? <CorrForm /> : <CorrPage id={id} />}
    </div>
  );
}
