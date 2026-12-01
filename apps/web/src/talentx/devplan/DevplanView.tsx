import { useEffect } from "react";
import { navigate } from "../../demo/route";
import { useDemo } from "../../demo/state";
import { personFor } from "../../demo/time-off";
import type { ViewProps } from "../../kernel/ui";
import { Outside } from "../../shell/Outside";
import { TalentGate } from "../switch/Gate";
import { DevList } from "./List";
import { PlanPage } from "./PlanPage";
import { W } from "./words";
import { useLocale } from "../../i18n/LocaleProvider";

/**
 * `#/talent-devplan/...`: list (default), person/<id>. HR, the General
 * manager, the line manager and the employee; IT has none of it. The
 * shell lets a typed path through, so the role is checked here, then the
 * switch (TalentGate, which shows the "not on" page while it is off). An
 * employee with the list opened goes straight to their own plan.
 */
export function DevplanView(p: ViewProps) {
  const { data, state } = useDemo();
  const { lang } = useLocale();
  const [page, id] = p.rest;
  const allowed = state.role !== "it";
  const on = state.talentOn.devplan;
  const me = state.meId ?? personFor(data, state.role);
  useEffect(() => {
    if (state.role === "employee" && on && allowed &&
      (page === undefined || page === "list")) {
      navigate("talent-devplan", "person", me);
    }
  }, [page, allowed, on, state.role, me]);
  if (!allowed) return <Outside />;
  return (
    <TalentGate id="devplan" title={W.gateTitle[lang]}>
      {(() => {
        switch (page) {
          case undefined:
          case "list": return <DevList />;
          case "person": return <PlanPage key={id} id={id ?? ""} />;
          default: return <Outside />;
        }
      })()}
    </TalentGate>
  );
}
