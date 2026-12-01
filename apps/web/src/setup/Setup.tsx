import { useEffect } from "react";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import type { FeatureId } from "../feature-switch/mirror";
import { FEATURE } from "../feature-switch/words";
import { useLocale } from "../i18n/LocaleProvider";
import { areasFor, firstRoute } from "../nav/registry";
import { Outside } from "../shell/Outside";
import { NotOn } from "../tenant/NotOn";
import type { ViewProps } from "../views";
import { AuditorAccess } from "./auditor/AuditorAccess";
import { SetupAccess } from "./access/SetupAccess";
import { IpAllowList } from "./security/IpAllowList";
import { SetupErp } from "./erp";
import { SetupPro } from "../pro/SetupPro";
import { SetupPrivacy } from "./privacy/SetupPrivacy";
import { SetupMore } from "./more";
import { WpsRoute } from "./wps-route/WpsRoute";
import { SetupRules } from "./rules/SetupRules";
import { SetupRuleChange } from "./rule-change";
import { SetupMigration } from "./migration/SetupMigration";
import { SetupStructure } from "./structure/SetupStructure";
import { SetupHome } from "./home/SetupHome";
import { SmsCodeSetup } from "./security/SmsCodeSetup";
import { SupportAccess } from "./security/SupportAccess";
import { UaePassSetup } from "./security/UaePassSetup";
import { Templates } from "./signing/Templates";
import { WhoSigns } from "./signing/WhoSigns";
import { seatOf } from "../nav/seats";
import { ConnectorsView } from "../connectors/ConnectorsView";

/**
 * One Setup view for the registry. Rule screens live under
 * `#/setup/rules/...`; access, connections and data under their own
 * prefixes (`access`, `connections`, `data`).
 */
export function Setup(p: ViewProps) {
  const { state } = useDemo();
  const { lang } = useLocale();
  const gate = switchedPage(p.rest);
  // A security page whose Feature switches setting is off answers "not on
  // for your company", as the Projects pages do (the URL is refused too).
  if (gate !== null && !state.featureOn[gate]) {
    return <NotOn title={FEATURE[gate].title[lang]} />;
  }
  if (p.rest.length === 0 && areasFor(seatOf(state), "setup").length > 0) {
    return <SetupHome />;
  }
  const bare = p.rest.length === 0 ||
    (p.rest[0] === "access" && p.rest.length === 1);
  return bare ? <SetupFront /> : <SetupArea {...p} />;
}

/** The Feature switches setting that gates each security page. */
const SWITCHED_PAGE: Partial<Record<string, FeatureId>> = {
  ip: "ip-allow-list", "sign-in-code": "sign-in-code",
  support: "support-access", "uae-pass": "uae-pass",
};

/** The gating feature of a `security/...` path, or null for any other. */
function switchedPage(rest: readonly string[]): FeatureId | null {
  if (rest[0] !== "security") return null;
  return SWITCHED_PAGE[rest[1] ?? "sign-in-code"] ?? null;
}

/**
 * Bare `#/setup` is the Setup home (every area and its state) for a
 * role that may open Setup. `#/setup/access` names no page: such a
 * role goes to its first area (the hash is replaced, so Back
 * does not land here again); any other role sees "not found".
 */
function SetupFront() {
  const { data, state } = useDemo();
  const first = areasFor(seatOf(state), "setup").length === 0 ? null
    : firstRoute(seatOf(state), "setup", { data, state });
  const to = first === null ? null
    : hrefOf(first.section, ...(first.rest ?? []));
  useEffect(() => {
    if (to !== null && to !== location.hash) location.replace(to);
  }, [to]);
  return to === null ? <Outside missing /> : null;
}

function SetupArea(p: ViewProps) {
  if (p.rest[0] === "erp") return <SetupErp {...p} />;
  if (p.rest[0] === "connectors") {
    return <ConnectorsView rest={p.rest.slice(1)} />;
  }
  if (p.rest[0] === "auditor") return <AuditorAccess />;
  if (p.rest[0] === "security" && p.rest[1] === "ip") {
    return <IpAllowList />;
  }
  if (p.rest[0] === "security" && p.rest[1] === "support") {
    return <SupportAccess />;
  }
  if (p.rest[0] === "security" && p.rest[1] === "uae-pass") {
    return <UaePassSetup />;
  }
  // `#/setup/security/sign-in-code`; the bare `#/setup/security` keeps
  // working and shows the same page.
  if (p.rest[0] === "security") return <SmsCodeSetup />;
  if (p.rest[0] === "pro") return <SetupPro />;
  if (p.rest[0] === "more") return <SetupMore {...p} />;
  if (p.rest[0] === "privacy") return <SetupPrivacy {...p} />;
  if (p.rest[0] === "wps-route") return <WpsRoute />;
  if (p.rest[0] === "structure") return <SetupStructure {...p} />;
  if (p.rest[0] === "migration") return <SetupMigration {...p} />;
  if (p.rest[0] === "rule-change") return <SetupRuleChange {...p} />;
  if (p.rest[0] === "who-signs") return <WhoSigns rest={p.rest.slice(1)} />;
  if (p.rest[0] === "request-templates") {
    return <Templates rest={p.rest.slice(1)} />;
  }
  return p.rest[0] === "rules" ? <SetupRules {...p} /> : <SetupAccess {...p} />;
}
