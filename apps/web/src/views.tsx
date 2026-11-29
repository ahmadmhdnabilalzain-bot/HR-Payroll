import type { ComponentType } from "react";
import type { Section } from "./demo/state";
import { DocPage } from "./docs/DocPage";
import { Home } from "./home/Home";
import { FleetView } from "./fleet/FleetView";
import { IntelRouter } from "./intel/IntelRouter";
import { ItView } from "./it/ItView";
import { ItemPage } from "./item/ItemPage";
import { IntelView } from "./intel/people/IntelView";
import { IntelPayView } from "./intel/pay/IntelPayView";
import { DocreadView } from "./docread/DocreadView";
import { OkrView } from "./okr/OkrView";
import { Me } from "./me/Me";
import { Messages } from "./messages/Messages";
import { ProPortal } from "./pro/ProPortal";
import { PayRun } from "./payrun/PayRun";
import { People } from "./people/People";
import { Reports } from "./reports/Reports";
import { SectionPage } from "./shell/SectionPage";
import { Setup } from "./setup/Setup";
import { TimeRouter } from "./time/TimeRouter";

/**
 * The views of the demo, one per top-level section. A section shows in
 * the top bar, the phone bar and the search palette only once it has a
 * view here, so there are never dead links. Builders of other sections
 * add their entry (one line) and nothing else in the shell.
 */
export interface ViewProps {
  /** Path parts after the section (`#/people/emp-001` → ["emp-001"]). */
  rest: string[];
}

export const VIEWS: Partial<Record<Section, ComponentType<ViewProps>>> = {
  home: Home,
  "pay-run": PayRun,
  people: People,
  "time-off": TimeRouter,
  reports: Reports,
  setup: Setup,
  s: SectionPage,
  me: Me,
  item: ItemPage,
  messages: Messages,
  it: ItView,
  pro: ProPortal,
  doc: DocPage,
  fleet: FleetView,
  okr: OkrView,
  intel: IntelRouter,
  "intel-pay": IntelPayView,
  docread: DocreadView,
};
