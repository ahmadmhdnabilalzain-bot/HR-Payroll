import type { DemoData } from "../demo/data/types";
import type { DemoState } from "../demo/state";
import { ALL_AREAS } from "../nav/areas";
import { areaOf } from "./derive";
import { isSchedulable, type Source } from "./model";
import type { Ctx } from "./rules";

/**
 * What the new-schedule form offers: the reports the viewer may
 * schedule, and the saved views they may name, as options with one
 * value each ("report:reports.summary", "view:view-1"), and back.
 */
export interface Option { value: string; label: string }

export const valueOf = (s: Source): string => s.kind === "report"
  ? `report:${s.areaId}` : `view:${s.viewId}`;

export function sourceOf(value: string): Source | null {
  const i = value.indexOf(":");
  const kind = value.slice(0, i);
  const id = value.slice(i + 1);
  if (id === "") return null;
  return kind === "report" ? { kind, areaId: id }
    : kind === "view" ? { kind, viewId: id } : null;
}

const office = (c: Ctx): boolean => c.role === "hr" || c.role === "gm";

/** Reports (areas) the viewer may schedule, in the registry's order. */
export function reportOptions(c: Ctx, lang: "en" | "ar"): Option[] {
  return ALL_AREAS.filter((a) => a.section === "reports" &&
    a.status === "live" && isSchedulable(a.id) &&
    (office(c) || c.mayOpen(a.id))).map((a) => ({ value:
    `report:${a.id}`, label: a.label[lang] }));
}

/** The viewer's saved views whose report can be scheduled. */
export function viewOptions(c: Ctx, d: DemoData, st: DemoState): Option[] {
  return st.savedViews.filter((v) => office(c) || v.by === c.me)
    .flatMap((v) => {
      const area = areaOf(d, st, { kind: "view", viewId: v.id });
      return area !== null && isSchedulable(area) && (office(c) ||
        c.mayOpen(area)) ? [{ value: `view:${v.id}`, label: v.name }] : [];
    });
}
