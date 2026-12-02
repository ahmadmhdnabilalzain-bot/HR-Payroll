import { useLocale } from "../i18n/LocaleProvider";
import { Card } from "../ui/kit";
import css from "./RulesUsed.module.css";
import { RULES } from "./rules";
import { useWords } from "./words";

/**
 * The "Rules used" drawer for the Meeting assistant: a plain disclosure
 * (content is in the page, open or shut, so it never depends on motion)
 * that lists every rule with its example. Keyboard reachable: the
 * summary is a 44px tap target. The kit card only holds the disclosure.
 */
export function RulesUsed() {
  const say = useWords();
  const lang = useLocale().lang;
  return (
    <Card pad="none" container className={css.box}>
      <details data-testid="rules-used">
        <summary className={css.sum}>{say("assist.open")}</summary>
        <div className={css.body}>
          <p className={css.lead}>{say("assist.intro")}</p>
          <p className={css.lead}>{say("assist.local")}</p>
          <p className={css.lead}>{say("assist.check")}</p>
          <p className={css.lead}>{say("assist.same")}</p>
          <ol className={css.list}>
            {RULES.map((r, i) => (
              <li key={r.id} className={css.item} data-rule={r.id}>
                <span className={css.n}>{say("assist.rule", { n: i + 1 })}
                </span>{" "}{lang === "ar" ? r.ar : r.en}
                <p className={css.ex} dir="auto">
                  {say("assist.example")}: {r.example}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </details>
    </Card>
  );
}
