import { useEffect } from "react";
import { navigate } from "../../demo/route";
import { useDemo } from "../../demo/state";
import { Outside } from "../../shell/Outside";
import type { ViewProps } from "../../kernel/ui";
import { useLocale } from "../../i18n/LocaleProvider";
import { TalentGate } from "../switch/Gate";
import { SuccessionMap } from "./Map";
import { maySucc } from "./model";
import { PersonPage } from "./PersonPage";
import { PoolPage, Pools } from "./Pools";
import { Report } from "./Report";
import { RolePage } from "./RolePage";
import { W } from "./words";

/**
 * `#/talent-succession/...`: map (default), role/<jobKey>, pools,
 * pool/<id>, person/<id>, report. HR and the General manager only: the
 * shell lets a typed path through, so the role is checked here, then
 * the switch (TalentGate, which passes by default).
 */
export function SuccessionView(p: ViewProps) {
  const { state } = useDemo();
  const { lang } = useLocale();
  const [page, id] = p.rest;
  const allowed = maySucc(state.role);
  const on = state.talentOn.succession;
  useEffect(() => {
    if (page === undefined && allowed && on) {
      navigate("talent-succession", "map");
    }
  }, [page, allowed, on]);
  if (!allowed) return <Outside />;
  return (
    <TalentGate id="succession" title={W.gateTitle[lang]}>
      {(() => {
        switch (page) {
          case undefined: return null;
          case "map": return <SuccessionMap />;
          case "role": return <RolePage key={id} jobKey={id ?? ""} />;
          case "pools": return <Pools />;
          case "pool": return <PoolPage key={id} id={id ?? ""} />;
          case "person": return <PersonPage key={id} id={id ?? ""} />;
          case "report": return <Report />;
          default: return <Outside />;
        }
      })()}
    </TalentGate>
  );
}
