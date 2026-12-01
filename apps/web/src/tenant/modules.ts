import { enabled as enabledIn } from "@payroll/tenant";
import type { Lang } from "../i18n/types";
import { registry } from "../kernel/registry";
import { tenantConfig } from "./tenant";

/**
 * Module flags (tenant-configuration spec 2.7, build step 7): the one
 * question every list asks before it shows a module. A module is on
 * when the tenant's config names it on, or, when the config is silent,
 * when its manifest's `sectors` includes the tenant's sector (all
 * sectors when the manifest leaves `sectors` out).
 *
 * The registry itself is never filtered: it is cached and the same for
 * every tenant, and a hidden module keeps its data (a hide, not a
 * delete). Navigation, search, Home, the inbox and the views ask here.
 */
export function enabled(moduleId: string): boolean {
  return enabledIn(tenantConfig(), moduleId, registry().modules);
}

/** Is the area's module on (an area no module owns is always shown)? */
export const areaOn = (areaId: string): boolean => {
  const m = registry().ownerOf("area", areaId);
  return m === null || enabled(m);
};

/** Is the module that owns a route section on? */
export const sectionOn = (section: string): boolean => {
  const m = registry().ownerOf("section", section);
  return m === null || enabled(m);
};

/** Is the module that owns an item page kind on? */
export const itemKindOn = (kind: string): boolean => {
  const m = registry().ownerOf("itemKind", kind);
  return m === null || enabled(m);
};

// NEEDS NATIVE REVIEW: the Arabic module titles are authored by Claude.
/** Arabic titles for the modules whose manifest title is English only
 * (the English title stays in each module.ts). */
const TITLE_AR: Record<string, string> = {
  videomeet: "روابط مقابلات الفيديو",
  verifyorders: "طلبات التحقق من الخلفية",
  internaljobs: "لوحة الوظائف الداخلية",
  jobboards: "لوحات الوظائف (موصلات تجريبية)",
};

/** The module's own title for the "not on" page, in the reader's
 * language. */
export function moduleTitle(moduleId: string, lang: Lang = "en"): string {
  const en = registry().modules.find((m) => m.id === moduleId)?.title ??
    moduleId;
  return lang === "ar" && TITLE_AR[moduleId] !== undefined
    ? TITLE_AR[moduleId] : en;
}
