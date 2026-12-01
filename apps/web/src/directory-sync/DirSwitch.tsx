import { useState } from "react";
import l from "../ledger/ledger.module.css";
import { useDir } from "./useDir";
import type { DirWhy } from "./rules";
import { WHY_KEY } from "./why";

/** The Setup switch, on every page of directory sync. Off by default:
 * while it is off the other pages show only this and a short line. */
export function DirSwitch() {
  const o = useDir();
  const { now, edit, tk, step } = o;
  const [why, setWhy] = useState<DirWhy | null>(null);
  const setting = now.setting;
  return (
    <section className={l.card} aria-label={tk("directorySync.switch")}>
      <label className={l.note}>
        <input type="checkbox" checked={setting.on} disabled={!edit}
          onChange={(e) => setWhy(step({ kind: "setting",
            on: e.target.checked, connector: setting.connector }))} />{" "}
        {tk("directorySync.switchLabel")}
      </label>
      <p className={l.note}>{tk("directorySync.switchHelp")}</p>
      <p className={l.note}>{tk("directorySync.demoNote")}</p>
      {!edit && <p className={l.note}>{tk("directorySync.readOnly")}</p>}
      {why !== null && <p className={l.alert} role="alert">
        {tk(WHY_KEY[why])}</p>}
    </section>
  );
}
