import { Card, SectionHeader } from "../ui/kit";
import { RuleForm, WorkForm } from "./Forms";
import { useWords } from "./words";
import s from "./compoff.module.css";

/** HR's two forms: add work from a missed punch, and the lapse rule. */
export function Forms() {
  const say = useWords();
  return (
    <>
      <Card as="section" container labelledBy="co-work">
        <SectionHeader level={2} id="co-work" title={say("work.title")} />
        <p className={s.lede}>{say("work.lede")}</p>
        <WorkForm />
      </Card>
      <Card as="section" container labelledBy="co-rule">
        <SectionHeader level={2} id="co-rule" title={say("rule.title")} />
        <RuleForm />
      </Card>
    </>
  );
}
