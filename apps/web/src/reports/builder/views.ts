import type { Role } from "../../demo/state";
import { datasetById } from "./datasets";
import { mayUse } from "./engine";
import { SHAREABLE_ROLES } from "./state";
import type {
  BuilderDataset,
  ReportDef,
  SavedReport,
  Viewer,
} from "./types";

/**
 * Saved views, pure. Sharing is by seat (base role), never by person,
 * and only to the seats that read reports: HR and the General manager.
 */

/** The seats a view can be shared with. */
export const shareableRoles = (): readonly Role[] => SHAREABLE_ROLES;

/**
 * The views this viewer sees: their own (same seat, or `by` when the
 * person is known) and those shared with their base role. A view over
 * a dataset the viewer may not use, or that no longer exists, is hidden
 * even from its owner, so a view never opens what the seat may not.
 */
export function visibleViews(views: readonly SavedReport[],
  viewer: Viewer, by?: string): SavedReport[] {
  return views.filter((v) => {
    const own = v.role === viewer.role || (by !== undefined && v.by === by);
    if (!own && !v.sharedWith.includes(viewer.role)) return false;
    const ds = datasetById(v.def.dataset);
    return ds !== undefined && mayUse(ds, viewer);
  });
}

/** The default name of a view: the dataset and its first columns. */
export function viewName(def: ReportDef, dataset: BuilderDataset,
  lang: "en" | "ar" = "en"): string {
  const labels = def.columns.slice(0, 3).map((id) =>
    dataset.columns.find((c) => c.id === id)?.label[lang] ?? id);
  const more = def.columns.length > 3 ? ", ..." : "";
  return labels.length === 0 ? dataset.label[lang]
    : `${dataset.label[lang]}: ${labels.join(", ")}${more}`;
}
