import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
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
  const { data, state, dispatch } = useDemo();
  const { lang } = useLocale();
  const say = useSay();
  const i = lang === "ar" ? 1 : 0;
  return (
    <div className={s.page}>
      <PageHead title={say("r.title")} lede={say("r.lede")}
        back={{ label: say("r.back"), href: hrefOf("assist", "ask") }} />
      {/* Read-only for a role that cannot switch it: information only. */}
      <section aria-labelledby="rules-switch" className={s.card}
        data-static={state.role === "hr" || state.role === "gm" ?
          undefined : ""}>
        <h2 id="rules-switch" className={s.h}>{say("ai.sw.head")}</h2>
        {state.role === "hr" || state.role === "gm" ? (
          <div className={s.switchRow}>
            <button type="button" role="switch" className={s.switch}
              aria-checked={state.aiSettings.enabled}
              aria-label={say("ai.sw.head")}
              onClick={() => dispatch({ type: "assist-ai-settings",
                enabled: !state.aiSettings.enabled,
                by: personFor(data, state.role), on: data.people.asOf })}>
              {say(state.aiSettings.enabled ? "ai.sw.on" : "ai.sw.off")}
            </button>
            <p className={s.muted}>{say("ai.sw.note")}</p>
          </div>) : (
          <p className={s.muted}>{say("ai.sw.read", { state: say(
            state.aiSettings.enabled ? "ai.sw.stateOn" : "ai.sw.stateOff")
          })}</p>)}
      </section>
      <ul className={s.rules}>
        {RULES.map((r) => {
          const mine = mayAsk(r, state.role);
          return (
            // A rule the viewer may not ask has nothing to open: reference
            // text only. The ones they may ask link to the Assistant.
            <li key={r.id} className={s.ruleItem} data-mine={mine}
              data-static={mine ? undefined : ""}>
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
