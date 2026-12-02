import { useState } from "react";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import b from "../ui/button.module.css";
import { Card } from "../ui/kit";
import { PageFoot, PageHead } from "../ui/templates";
import { useToast } from "../ui/Toast";
import { maySettings } from "./model";
import { PAY_MODES, type PayMode } from "./state";
import { useS } from "./text";
import { MODE_KEY } from "./words";
import s from "./suspension.module.css";

/** `#/suspension/settings`: the client's pay policy for a suspension.
 * HR saves (a version is audited); the General manager reads. Until the
 * client chooses, pay does not change. */
export function SuspensionSettings() {
  const x = useS();
  const { data, state, dispatch } = useDemo();
  const toast = useToast();
  const pol = state.suspPolicy;
  const [mode, setMode] = useState<PayMode>(pol.mode);
  const [divisor, setDivisor] = useState(String(pol.divisor));
  const may = maySettings(state);
  if (state.role !== "hr" && state.role !== "gm") {
    return (
      <section className={`${s.page} ${s.frame}`}>
        <PageHead title={x("setTitle")} />
        <Card informational>
          <p role="status">{x("outside")}</p>
        </Card>
        <PageFoot />
      </section>
    );
  }
  return (
    <form className={`${s.page} ${s.frame}`} aria-labelledby="ss-h"
      onSubmit={(e) => {
        e.preventDefault();
        if (!may) return;
        dispatch({ type: "susp-policy", mode, divisor: Number(divisor),
          on: data.people.asOf, by: personFor(data, state.role) });
        toast.show(x("toastPolicy"));
      }}>
      <PageHead id="ss-h" title={x("setTitle")} lede={x("setLede")}
        back={{ label: x("back"), href: hrefOf("suspension") }} />
      <Card pad="md" className={s.block}>
        <p className={s.muted} data-testid="susp-version">
          {x("setVersion", { n: pol.version })}</p>
        <div className={s.field}>
          <label className={s.label} htmlFor="susp-mode">{x("setMode")}
          </label>
          <select id="susp-mode" className={s.input} value={mode}
            disabled={!may}
            onChange={(e) => setMode(e.target.value as PayMode)}>
            {PAY_MODES.map((m) => (
              <option key={m} value={m}>{x(MODE_KEY[m])}</option>))}
          </select>
        </div>
        <div className={s.field}>
          <label className={s.label} htmlFor="susp-div">{x("setDivisor")}
          </label>
          <input id="susp-div" className={s.input} type="number" min={20}
            max={31} value={divisor} disabled={!may}
            onChange={(e) => setDivisor(e.target.value)} />
        </div>
        <p className={s.muted}>{x("setNote")}</p>
        {may && <div className={s.row}>
          <button type="submit" className={`${b.btn} ${b.primary}`}>
            {x("setSave")}</button></div>}
      </Card>
      <PageFoot />
    </form>
  );
}
