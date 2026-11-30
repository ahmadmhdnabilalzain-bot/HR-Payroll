import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { PageHead } from "../ui/templates";
import { mayAsk } from "./match";
import { CATEGORY_RULES } from "./receipt/category";
import { ROLE_WORD, RULES } from "./rules";
import { useSay } from "./words";
import s from "./assist.module.css";

/**
 * Every documented rule of the Assistant, from the rule table itself
 * (rules.ts): the id, the rule in a sentence, what it reads, who can ask
 * it and the example questions (each opens the Assistant with that
 * question for the rules the viewer may ask). Then the receipt scanner's
 * category words.
 */
export function Rules() {
  const { state } = useDemo();
  const { lang } = useLocale();
  const say = useSay();
  const i = lang === "ar" ? 1 : 0;
  return (
    <div className={s.page}>
      <PageHead title={say("r.title")} lede={say("r.lede")}
        back={{ label: say("r.back"), href: hrefOf("assist", "ask") }} />
      <ul className={s.rules}>
        {RULES.map((r) => {
          const mine = mayAsk(r, state.role);
          return (
            <li key={r.id} className={s.ruleItem} data-mine={mine}>
              <h2 className={s.h}><span className={s.id}>{r.id}</span>{" "}
                {mine ? say("r.mine") : say("r.notMine")}</h2>
              <p>{r.text[i]}</p>
              <p className={s.muted}>{say("d.reads")}: {r.reads[i]}</p>
              <p className={s.muted}>{say("d.who")}: {r.who.map((w) =>
                ROLE_WORD[w][i]).join(", ")}</p>
              <h3 className={s.h}>{say("r.examples")}</h3>
              <ul className={s.list}>
                {r.examples[lang].map((q) => (
                  <li key={q}>{mine ? <a href={hrefOf("assist", "ask", q)}>
                    {q}</a> : q}</li>))}
              </ul>
            </li>
          );
        })}
      </ul>
      <section aria-labelledby="rules-cat">
        <h2 id="rules-cat" className={s.h}>{say("r.categories")}</h2>
        <p className={s.muted}>{say("r.categoriesLede")}</p>
        <table className={s.table}>
          <tbody>
            {CATEGORY_RULES.map((c) => (
              <tr key={c.kind}>
                <th scope="row">{c.kind}</th>
                <td>{[...c.en, ...c.ar].join(", ")}</td>
              </tr>))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
