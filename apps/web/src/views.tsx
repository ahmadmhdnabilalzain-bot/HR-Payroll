import type { ComponentType } from "react";
import type { Section } from "./demo/state";
import { lazyRecord } from "./kernel/lazy";
import { ui, type ViewProps } from "./kernel/ui";

/**
 * The views of the demo, one per top-level section. A section shows in
 * the top bar, the phone bar and the search palette only once it has a
 * view here, so there are never dead links. A module registers its view
 * in its own `module.ui.tsx` (`views: () => ({ okr: OkrView })`); this
 * file is never edited to add one.
 */
export type { ViewProps };

export const VIEWS: Partial<Record<Section, ComponentType<ViewProps>>> =
  lazyRecord(() => ui().views());
