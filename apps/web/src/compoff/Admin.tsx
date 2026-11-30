import { RuleForm, WorkForm } from "./Forms";
import { useWords } from "./words";
import s from "./compoff.module.css";

/** HR's two forms: add work from a missed punch, and the lapse rule. */
export function Forms() {
  const say = useWords();
  return (
    <>
      <section className={s.block} aria-labelledby="co-work">
        <h2 id="co-work" className={s.title}>{say("work.title")}</h2>
        <p className={s.lede}>{say("work.lede")}</p>
        <WorkForm />
      </section>
      <section className={s.block} aria-labelledby="co-rule">
        <h2 id="co-rule" className={s.title}>{say("rule.title")}</h2>
        <RuleForm />
      </section>
    </>
  );
}
