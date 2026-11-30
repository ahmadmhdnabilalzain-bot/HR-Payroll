import { useState } from "react";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import b from "../ui/button.module.css";
import { PageHead } from "../ui/templates";
import { useToast } from "../ui/Toast";
import { useActor, useSay } from "./shared";
import s from "./dataimport.module.css";

/** `#/dimport/settings`: `dataimport.rollbackNeedsGm`, versioned. */
export function ImportSettingsPage() {
  const say = useSay();
  const { state, dispatch } = useDemo();
  const me = useActor();
  const toast = useToast();
  const now = state.diSettings;
  const [on, setOn] = useState(now.rollbackNeedsGm);
  const [extra, setExtra] = useState(now.extraChecks === true);
  const may = !me.readOnly;
  return (
    <div className={s.frame}>
      <PageHead title={say("settingsTitle")}
        back={{ label: say("back"), href: hrefOf("dimport") }} />
      <form className={s.block} onSubmit={(e) => {
        e.preventDefault();
        dispatch({ type: "di-settings", rollbackNeedsGm: on,
          extraChecks: extra, by: me.by, role: state.role, on: me.today });
        toast.show(say("saved", { n: now.version + 1 }));
      }}>
        <label className={s.check}>
          <input type="checkbox" checked={on} disabled={!may}
            onChange={(e) => setOn(e.target.checked)} />
          {say("settingLabel")}
        </label>
        <p className={s.muted}>{say("settingId")}</p>
        <p className={s.note}>{say("settingNote")}</p>
        <label className={s.check}>
          <input type="checkbox" checked={extra} disabled={!may}
            onChange={(e) => setExtra(e.target.checked)} />
          {say("extraLabel")}
        </label>
        <p className={s.muted}>{say("extraId")}</p>
        <p className={s.note}>{say("extraNote")}</p>
        <p className={s.muted}>{say("version", { n: now.version })}</p>
        <div className={s.row}>
          <button type="submit" className={`${b.btn} ${b.primary}`}
            disabled={!may}>{say("save")}</button>
        </div>
      </form>
    </div>
  );
}
