import { PageHead } from "../ui/templates";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { meOf } from "../payrun/flow/view";
import b from "../ui/button.module.css";
import { accessOf } from "./access";
import { ENTITIES } from "./data";
import { SCOPED_SEATS } from "./state";
import { useWords } from "./words";
import { useLocale } from "../i18n/LocaleProvider";
import { Card, SectionHeader } from "../ui/kit";
import s from "./overview.module.css";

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
    return <section><PageHead title={say("denied")} /></section>;
  }
  const on = state.entities.groupView;
  const may = accessOf(state).office;
  const { lang } = useLocale();
  return (
    <section className={s.page}>
      <PageHead title={say("a.sw.title")} />
      <p>{say("a.sw.what")}</p>
      <p className={s.note}>{say("a.sw.default")}</p>
      <Card as="div" container pad="md">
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
      </Card>
      {on && may && (
        <Card as="div" container pad="md">
          <fieldset className={s.row}>
            <legend>{say("a.sw.scopeTitle")}</legend>
            <p className={s.note}>{say("a.sw.scopeNote")}</p>
            {SCOPED_SEATS.map((seat) => (
              <label key={seat}>
                {say("a.sw.scopeSeat", { seat: say(`a.sw.seat.${seat}`) })}{" "}
                <select data-testid={`scope-${seat}`}
                  value={state.entities.scopes[seat] ?? ""}
                  onChange={(ev) => dispatch({ type: "ent-scope", seat,
                    entityId: ev.target.value === "" ? null
                      : ev.target.value, by: meOf(data, state) })}>
                  <option value="">{say("a.sw.scopeNone")}</option>
                  {ENTITIES.map((e) => (
                    <option key={e.id} value={e.id}>{e.name[lang]}</option>))}
                </select>
              </label>))}
          </fieldset>
        </Card>)}
      {on ? (
        <Card as="div" container pad="md">
          <nav aria-label={say("a.sw.adds")}>
            <SectionHeader level={2} title={say("a.sw.adds")} />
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
        </Card>
      ) : <p className={s.note}>{say("a.sw.offList")}</p>}
    </section>
  );
}
