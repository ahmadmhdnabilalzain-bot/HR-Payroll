import type { ComponentType } from "react";
import type { ViewProps } from "../../views";
import { BuilderPage } from "./Builder";
import { FeedPage } from "./Feed";
import { StatutoryPage } from "./Statutory";

/** Report builder screens for the Reports router (HR and General
 * manager). Each page is wrapped by its own gate (gate.tsx): while the
 * setting is OFF it shows a plain "not on" page with the switch. */
export const BUILDER_SCREENS: Record<string,
  { view: ComponentType<ViewProps> }> = {
  builder: { view: BuilderPage },
  feed: { view: FeedPage },
  statutory: { view: StatutoryPage },
};
