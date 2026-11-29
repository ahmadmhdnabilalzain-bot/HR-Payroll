import { intelStore } from "./state";
import type { ModuleId } from "./modules";

/**
 * The navigation registry's one question about a module: is it on in
 * this tenant? Kept in its own file so the registry imports no screen.
 */
export const moduleOnById = (id: string): boolean =>
  intelStore.get().settings.flags[id as ModuleId] ?? false;
