import { useState } from "react";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import b from "../ui/button.module.css";
import { Card } from "../ui/kit";
import { useToast } from "../ui/Toast";
import { Outside } from "../shell/Outside";
import { PageHead } from "../ui/templates";
import tp from "../ui/templates/templates.module.css";
import { MIN_CHOICES, partSettingOf } from "./state";
import { Nav } from "./Nav";
import { useWords } from "./words";
import s from "./partleave.module.css";

/** `#/partleave/setup`: the switch, the shortest request and whether
 * times are allowed. Always opens, so the feature can be switched on.
 * Each save is a new version; nothing is edited in place. */
export function PartSettings() {
  const say = useWords();
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const now = partSettingOf(state);
  const [on, setOn] = useState(now.enabled);
  const [min, setMin] = useState(now.minMinutes);
  const [hours, setHours] = useState(now.hoursAllowed);
  if (state.role !== "hr" && state.role !== "gm") {
    return <Outside />;
  }
  const may = !state.readOnly;
  const last = state.partSettings.at(-1);
  return (
    <div className={tp.page}>
      <PageHead title={say("set.title")} lede={say("set.lede")} />
      <Nav here="setup" />
      <Card container pad="md">
        <form className={s.form} onSubmit={(e) => {
          e.preventDefault();
          dispatch({ type: "pl-settings", by: personFor(data, state.role),
            on: data.people.asOf, enabled: on, minMinutes: min,
            hoursAllowed: hours });
          toast.show(say("set.saved"));
        }}>
          <label className={s.choice} data-on={on}>
            <span><input type="checkbox" checked={on} disabled={!may}
              data-testid="partleave-switch"
              onChange={(e) => setOn(e.target.checked)} />{" "}
            <strong>{say("set.on")}</strong></span>
            <span className={s.muted}>{say("set.onHelp")}</span>
          </label>
          <label><strong>{say("set.min")}</strong>
            <select value={min} disabled={!may}
              onChange={(e) => setMin(Number(e.target.value))}>
              {MIN_CHOICES.map((n) => <option key={n} value={n}>
                {say("set.minOpt", { n })}</option>)}
            </select></label>
          <label className={s.choice} data-on={hours}>
            <span><input type="checkbox" checked={hours} disabled={!may}
              onChange={(e) => setHours(e.target.checked)} />{" "}
            <strong>{say("set.hours")}</strong></span>
            <span className={s.muted}>{say("set.hoursHelp")}</span>
          </label>
          {may && <button type="submit"
            className={`${b.btn} ${b.primary}`}>{say("set.save")}</button>}
        </form>
      </Card>
      <Card informational pad="sm">
        <p className={s.muted}>{last === undefined ? say("set.none")
          : say("set.version", { n: last.version, date: last.on })}</p>
      </Card>
    </div>
  );
}
