import { useState } from "react";
import { useDemo } from "../demo/state";
import s from "../hrflags/flags.module.css";
import b from "../ui/button.module.css";
import { RateTable } from "./RateTable";
import { pensionSettingsOf } from "./state";
import { usePensionSteps } from "./use";
import { useWords } from "./words";

/**
 * On `#/paypolicy`: the two pension settings (`payroll.computePension`,
 * `company.difcEmployer`), both off by default. A save is a new
 * version through the store, so it is audited; HR and the general
 * manager only, like the unjustified-absence setting.
 */
export function PensionSettingsBlock() {
  const say = useWords();
  const { state } = useDemo();
  const steps = usePensionSteps();
  const now = pensionSettingsOf(state);
  const extras = state.featureOn["pension-extras"];
  const [compute, setCompute] = useState(now.computePension);
  const [difc, setDifc] = useState(now.difcEmployer);
  if (state.role !== "hr" && state.role !== "gm") return null;
  const last = state.pension.settings.at(-1);
  return (
    <form className={s.form} data-pension-settings="" onSubmit={(e) => {
      e.preventDefault();
      steps.saveSettings({ computePension: compute, difcEmployer: difc });
    }}>
      <fieldset className={s.form}>
        <legend><strong>{say("set.title")}</strong></legend>
        <p className={s.muted}>{say("set.lede")}</p>
        <label className={s.choice} data-on={compute}>
          <span><input type="checkbox" checked={compute}
            disabled={!steps.may} name="compute-pension"
            onChange={(e) => setCompute(e.target.checked)} />{" "}
          <strong>{say("set.compute")}</strong></span>
          <span className={s.muted}>{say("set.computeHelp")}</span>
        </label>
        <label className={s.choice} data-on={difc}>
          <span><input type="checkbox" checked={difc}
            disabled={!steps.may} name="difc-employer"
            onChange={(e) => setDifc(e.target.checked)} />{" "}
          <strong>{say("set.difc")}</strong></span>
          <span className={s.muted}>{say("set.difcHelp")}</span>
        </label>
      </fieldset>
      {now.computePension && extras && <RateTable />}
      {steps.may && <button type="submit"
        className={`${b.btn} ${b.secondary}`}>{say("set.save")}</button>}
      <p className={s.hist}>{last === undefined ? say("set.none")
        : say("set.version", { n: last.version, on: last.on })}</p>
    </form>
  );
}
