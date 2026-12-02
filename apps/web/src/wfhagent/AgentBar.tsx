import { useState } from "react";
import { indicatorRequired } from "@payroll/time-client/agent";
import { hrefOf } from "../demo/route";
import { Button } from "../ui/Button";
import { PauseSheet } from "./DemoAgent";
import { useWfh } from "./useWfh";
import s from "./wfhagent.module.css";

/**
 * The agent's indicator, on every page while the Demo agent runs or
 * is paused (the protocol's rule: `indicatorRequired`). It says what
 * is counted, and holds Pause or Resume and a link to the agent page.
 * Mounted once in the shell; draws nothing while the agent is off.
 */
export function AgentBar() {
  const { t, me, asOf, dispatch, session } = useWfh();
  const [pausing, setPausing] = useState(false);
  if (!indicatorRequired(session)) return null;
  const paused = session.phase === "paused";
  return (
    <div className={s.bar} role="status" aria-live="polite"
      data-testid="wfh-indicator">
      <span>{t(paused ? "wfh.indicatorPaused" : "wfh.indicatorRunning")}
      </span>
      <span className={s.barLinks}>
        <a className={s.barLink} href={hrefOf("wfh-agent", "me")}>
          {t("wfh.demoLabel")}</a>
        <Button variant="secondary" onClick={() => paused
          ? dispatch({ type: "wfha-resume", employeeId: me, on: asOf })
          : setPausing(true)}>
          {t(paused ? "wfh.resume" : "wfh.pause")}</Button>
      </span>
      <PauseSheet open={pausing} onClose={() => setPausing(false)} />
    </div>
  );
}
