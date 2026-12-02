import { useDemo } from "../demo/state";
import { Person } from "./Directory";
import { Frame } from "./IntranetView";
import { directoryRows, meOf, today } from "./model";
import { useSay } from "./words";
import s from "./intranet.module.css";

/** `#/intranet/me`: my row, and the choice to hide my phone. */
export function MyEntry() {
  const { data, state, dispatch } = useDemo();
  const { say } = useSay();
  const me = meOf(data, state);
  const hidden = state.netHidePhone.includes(me);
  const row = directoryRows(data, state, "").find((r) => r.id === me);
  return (
    <Frame id="net-h" title={say("mineTitle")} lede={say("mineLede")}
      tab="me">
      <label className={s.check}>
        <input type="checkbox" checked={hidden}
          onChange={(e) => dispatch({ type: "net-phone", personId: me,
            hide: e.target.checked, on: today(data), by: me })} />
        {say("hidePhone")}
      </label>
      <p className={s.muted} role="status" data-testid="net-phone-state">
        {hidden ? say("phoneHidden") : say("phoneShown")}</p>
      {row !== undefined && (
        <ul className={s.list}><Person r={row} /></ul>)}
    </Frame>
  );
}
