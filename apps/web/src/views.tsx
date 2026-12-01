import type { ComponentType } from "react";
import type { Section } from "./demo/state";
import { featureSectionOn } from "./feature-switch/mirror";
import { lazyRecord } from "./kernel/lazy";
import { registry } from "./kernel/registry";
import { ui, type ViewProps } from "./kernel/ui";
import { useLocale } from "./i18n/LocaleProvider";
import { b6SectionOn } from "./b6/gate";
import { NotOn } from "./tenant/NotOn";
import { moduleTitle, sectionOn } from "./tenant/modules";

/**
 * The views of the demo, one per top-level section. A section shows in
 * the top bar, the phone bar and the search palette only once it has a
 * view here, so there are never dead links. A module registers its view
 * in its own `module.ui.tsx` (`views: () => ({ okr: OkrView })`); this
 * file is never edited to add one.
 *
 * A view of a module the tenant has not switched on answers "not on for
 * your company" (spec 2.7 rule 4), never a blank page. The check runs
 * when the view renders, so a tenant change shows at once.
 */
export type { ViewProps };

function guarded(section: string, View: ComponentType<ViewProps>)
  : ComponentType<ViewProps> {
  function Guarded(p: ViewProps) {
    const { lang } = useLocale();
    if (
      sectionOn(section) &&
      b6SectionOn(section) &&
      featureSectionOn(section, p.rest)
    ) {
      return <View {...p} />;
    }
    const m = registry().ownerOf("section", section) ?? section;
    return <NotOn title={moduleTitle(m, lang)} />;
  }
  return Guarded;
}

/**
 * The page a refused deep link shows for a section, when its module gives
 * one (kernel/ui.ts `refusals`); undefined means the shared page.
 */
export function refusalOf(section: Section)
  : ComponentType<ViewProps> | undefined {
  return ui().refusals()[section];
}

export const VIEWS: Partial<Record<Section, ComponentType<ViewProps>>> =
  lazyRecord(() => Object.fromEntries(Object.entries(ui().views())
    .map(([k, v]) => [k, guarded(k, v)])));
