import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { useLocale } from "../i18n/LocaleProvider";
import { Card, IconChip, SectionHeader } from "../ui/kit";
import { ScrollText, ShieldCheck } from "../ui/kit/icons";
import { PageHead } from "../ui/templates";
import { mayAsk } from "./match";
import { CATEGORY_RULES } from "./receipt/category";
import { ROLE_WORD, RULES } from "./rules";
import { useSay } from "./words";
import s from "./assist.module.css";
import tpl from "../ui/templates/templates.module.css";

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
  const canSwitch = state.role === "hr" || state.role === "gm";
  return (
    <div className={`${tpl.page} ${s.page}`}>
      <PageHead title={say("r.title")} lede={say("r.lede")}
        back={{ label: say("r.back"), href: hrefOf("assist", "ask") }} />
      {/* Read-only for a role that cannot switch it: information only. */}
      <Card as="section" labelledBy="rules-switch" pad="md"
        informational={!canSwitch} container={canSwitch}>
        <div className={s.body}>
          <SectionHeader id="rules-switch" title={(
            <span className={s.titleRow}>
              <IconChip icon={ShieldCheck} size={28} />
              {say("ai.sw.head")}
            </span>)} />
          {canSwitch ? (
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
        </div>
      </Card>
      <ul className={s.rules}>
        {RULES.map((r) => {
          const mine = mayAsk(r, state.role);
          return (
            // A rule the viewer may not ask has nothing to open: reference
            // text only, so the row is marked information (data-static).
            // The ones they may ask link to the Assistant.
            <li key={r.id} data-mine={mine}
              data-static={mine ? undefined : ""}>
              <Card pad="md" informational={!mine} container={mine}>
                <div className={s.body}>
                  <SectionHeader level={2} title={(
                    <>
                      <span className={s.id}>{r.id}</span>{" "}
                      {mine ? say("r.mine") : say("r.notMine")}
                    </>)} />
                  <p>{r.text[i]}</p>
                  <p className={s.muted}>{say("d.reads")}: {r.reads[i]}</p>
                  <p className={s.muted}>{say("d.who")}: {r.who.map((w) =>
                    ROLE_WORD[w][i]).join(", ")}</p>
                  <SectionHeader level={3} title={say("r.examples")} />
                  <ul className={s.examples}>
                    {r.examples[lang].map((q) => (
                      <li key={q}>{mine ? <a href={hrefOf("assist", "ask",
                        q)}>{q}</a> : q}</li>))}
                  </ul>
                </div>
              </Card>
            </li>
          );
        })}
      </ul>
      <Card as="section" labelledBy="rules-cat" pad="md" informational>
        <div className={s.body}>
          <SectionHeader id="rules-cat" title={(
            <span className={s.titleRow}>
              <IconChip icon={ScrollText} size={28} />
              {say("r.categories")}
            </span>)} />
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
        </div>
      </Card>
    </div>
  );
}
