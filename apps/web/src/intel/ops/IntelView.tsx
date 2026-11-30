import { Suspense, type ComponentType } from "react";
import { useLocale } from "../../i18n/LocaleProvider";
import { Loading } from "../../ui/templates";
import type { ViewProps } from "../../views";
import { mayOpenPage, PAGE_MODULE } from "./access";
import { BusFactorPage } from "./BusFactorPage";
import { ClashPage } from "./ClashPage";
import { ContractorsPage } from "./ContractorsPage";
import { CreepPage } from "./CreepPage";
import { Front } from "./Front";
import { HousingPage } from "./HousingPage";
import { enabled, moduleOf, offReason, type OpsModuleId } from "./ops-modules";
import { OneOnOnePage } from "./OneOnOnePage";
import { PpePage } from "./PpePage";
import { RampPage } from "./RampPage";
import { RollCallPage } from "./RollCallPage";
import { Settings } from "./Settings";
import { SkillsPage } from "./SkillsPage";
import { NotAvailable, NotOn, useOps } from "./ui";

/**
 * `#/intel`: the intelligence and operations pack.
 *
 *   #/intel                    the modules that are on for this seat
 *   #/intel/bus-factor, skills, ramp, one-on-one[/<id>], role-creep,
 *   contractors, clash, housing, ppe, roll-call[/<id>]
 *   #/intel/ops-settings       HR: switches, holidays, limits
 *
 * The shell lets any role reach an unlisted `#/intel/...` path, so
 * every page here checks the module switch and the role itself. A
 * module that is off answers with "not on for your company".
 */
const PAGES: Readonly<Record<string, ComponentType<{ id?: string }>>> = {
  clash: ClashPage,
  "bus-factor": BusFactorPage,
  skills: SkillsPage,
  ramp: RampPage,
  ppe: PpePage,
  contractors: ContractorsPage,
  housing: HousingPage,
  "roll-call": RollCallPage,
  "role-creep": CreepPage,
  "one-on-one": OneOnOnePage,
};

export function IntelView(p: ViewProps) {
  const { t } = useLocale();
  return (
    <Suspense fallback={<Loading label={t("swIntelOps.ivLoading")} />}>
      <Routed rest={p.rest} />
    </Suspense>
  );
}

function Routed(p: { rest: string[] }) {
  const c = useOps();
  const { t } = useLocale();
  const [page, id] = p.rest;
  if (page === undefined) return <Front />;
  if (page === "ops-settings") return <Settings />;
  const mod = PAGE_MODULE[page];
  const View = PAGES[page];
  if (mod === undefined || View === undefined) return <NotAvailable />;
  if (!enabled(c.set, mod as OpsModuleId)) {
    return <NotOn title={moduleOf(mod)?.title ?? t("swIntelOps.ivThisPage")}
      why={offReason(c.set, mod as OpsModuleId)}
      canSwitch={c.viewer.role === "hr"} />;
  }
  if (!mayOpenPage(page, c.viewer)) return <NotAvailable />;
  return <View {...(id === undefined ? {} : { id })} />;
}
