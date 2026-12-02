import { GOV_MODULES } from "../../demo/data/governance";
import { Card } from "../../ui/kit";
import type { GovModuleId } from "../../demo/data/governance-types";
import { useDemo } from "../../demo/state";
import { useLocale } from "../../i18n/LocaleProvider";
import b from "../../ui/button.module.css";
import type { ViewProps } from "../../views";
import { canOpen, viewerOf, type GovModuleKey } from "./access";
import { GovPage, NotOpen, SceneNote, govHref } from "./bits";
import { BinderPage } from "./BinderPage";
import { FraudPage } from "./FraudPage";
import { LatencyPage } from "./LatencyPage";
import { LawPage } from "./LawPage";
import { PassportPage } from "./PassportPage";
import { RoutingPage } from "./RoutingPage";
import { SettingsPage } from "./SettingsPage";
import { StepUpPage } from "./StepUpPage";
import s from "./gov.module.css";

const PATH: Record<GovModuleId, string> = { fraud: "fraud",
  stepup: "step-up", passport: "passport", binder: "binder",
  latency: "latency", routing: "routing", lawwatch: "law" };

/**
 * `#/intel`: the intelligence and governance modules. The shell lets
 * any role reach an unlisted `#/intel/...` path, so every page checks
 * the seat and the tenant switch itself (access.ts):
 *
 *   #/intel                    what this seat may open
 *   #/intel/fraud              payroll checks (items open at #/item/gov)
 *   #/intel/step-up[/<id>]     step-up approval
 *   #/intel/passport[/<site>]  site passport
 *   #/intel/binder[/<person>]  case binder (needs a case and a reason)
 *   #/intel/latency            approval speed
 *   #/intel/routing            approval routing
 *   #/intel/law[/<draft>]      law watch
 *   #/intel/governance-settings  modules and their settings
 */
export function GovernanceView(p: ViewProps) {
  const [page, id] = p.rest;
  switch (page) {
    case undefined: return <Hub />;
    case "fraud": return <FraudPage />;
    case "step-up": return <StepUpPage key={id} id={id} />;
    case "passport": return <PassportPage key={id} site={id} />;
    case "binder": return <BinderPage key={id} person={id} />;
    case "latency": return <LatencyPage />;
    case "routing": return <RoutingPage />;
    case "law": return <LawPage />;
    case "governance-settings": return <SettingsPage />;
    default: return <NotOpen off={false} />;
  }
}

function Hub() {
  const { t } = useLocale();
  const { data, state } = useDemo();
  const v = viewerOf(data, state);
  const mine = GOV_MODULES.filter((m) => canOpen(v, m.id as
    GovModuleKey));
  return (
    <GovPage id="gov-h" title={t("swIntelGov.govName")}
      lede={t("swIntelGov.hubLede")}>
      {mine.length === 0 ? (
        <NotOpenInline />
      ) : (
        <ul className={s.hub}>
          {mine.map((m) => (
            <li key={m.id}>
              <Card href={govHref(PATH[m.id])} className={s.hubLink}>
                <strong>{m.title}</strong>
                <span className={s.muted}>{m.job}</span>
              </Card>
            </li>
          ))}
        </ul>
      )}
      {canOpen(v, "settings") && (
        <p><a className={`${b.btn} ${b.secondary}`}
          href={govHref("governance-settings")}>
          {t("swIntelGov.hubSettings")}</a></p>)}
      <SceneNote />
    </GovPage>
  );
}

function NotOpenInline() {
  const { t } = useLocale();
  return <p className={s.muted}>{t("swIntelGov.hubNothing")}</p>;
}
