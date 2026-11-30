// NEEDS NATIVE REVIEW: authored by Claude, not yet confirmed by a
// native speaker.
import { collectCatalogue } from "../catalogue";
import type { ArCatalogParts, ArOf } from "../types";
import type { EnCatalog } from "../en";

/**
 * The Arabic catalog, found by glob like the English one. Assigning
 * the parts to `ArOf<EnCatalog>` fails typecheck for a missing file.
 */
const files = import.meta.glob<Record<string, unknown>>(
  ["./*.ts", "!./index.ts", "!./*-*.ts"],
  { eager: true },
);

const parts = collectCatalogue(files) as unknown as ArCatalogParts;

export const ar: ArOf<EnCatalog> = parts;
