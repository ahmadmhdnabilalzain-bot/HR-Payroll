import { PageHead } from "../ui/templates";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { meOf } from "../payrun/flow/view";
import b from "../ui/button.module.css";
import { accessOf } from "./access";
import { useWords } from "./words";
import s from "./overview.module.css";
import t from "../ui/templates/templates.module.css";

/** What turning Group view on adds: label key, then route. */
export const GROUP_PAGES: readonly (readonly [string, string[]])[] = [
  ["a.sw.profile", ["profile"]], ["a.sw.rates", ["rates"]],
  ["a.sw.pay", ["pay"]], ["a.sw.ledger", ["ledger"]],
  ["a.sw.moves", ["moves"]], ["a.sw.recharges", ["recharges"]],
  ["a.sw.all", []],
];

/**
 * `#/entities/setup`: the Setup "Group view" switch. Off by default.
 * HR and the General manager change it; everyone else who may open the
 * page reads the state and why it is theirs to leave. The IT manager
 * is turned away. Reachable while the group is off (it is the way in).
 */
export function SetupSwitch() {
  const { data, state, dispatch } = useDemo();
  const say = useWords();
  if (state.role === "it") {
    return (
      <section className={t.page}>
        <PageHead title={say("denied")} />
      </section>);
  }
  const on = state.entities.groupView;
  const may = accessOf(state).office;
  return (
    <section className={t.page}>
      <PageHead title={say("a.sw.title")} />
      <p>{say("a.sw.what")}</p>
      <p className={s.note}>{say("a.sw.default")}</p>
      <div className={s.row}>
        <p role="status" className={s.state} data-on={on}>
          {say(on ? "a.sw.isOn" : "a.sw.isOff")}
        </p>
        {may ? (
          <button type="button" className={`${b.btn} ${b.primary}`}
            aria-pressed={on} data-testid="group-view-switch"
            onClick={() => dispatch({ type: "ent-view", on: !on,
              by: meOf(data, state) })}>
            {say(on ? "a.sw.turnOff" : "a.sw.turnOn")}
          </button>
        ) : <p className={s.note}>{say("a.sw.readOnly")}</p>}
      </div>
      <p className={s.note}>{say("a.sw.palette")}</p>
      {on ? (
        <nav aria-label={say("a.sw.adds")}>
          <h2>{say("a.sw.adds")}</h2>
          <ul className={s.links}>
            {GROUP_PAGES.map(([k, rest]) => (
              <li key={k}>
                <a className={s.link} href={hrefOf("entities", ...rest)}>
                  {say(k)}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      ) : <p className={s.note}>{say("a.sw.offList")}</p>}
    </section>
  );
}
