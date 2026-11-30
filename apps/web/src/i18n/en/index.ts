import { collectCatalogue } from "../catalogue";
import type { EnCatalogParts } from "../types";

/**
 * The English catalog; the Arabic one is typed from it. Every
 * `./<name>.ts` is found by glob, so adding or deleting one needs no
 * edit here; a `-` in the name marks a helper that is not a namespace.
 */
const files = import.meta.glob<Record<string, unknown>>(
  ["./*.ts", "!./index.ts", "!./*-*.ts"],
  { eager: true },
);

export const en = collectCatalogue(files) as unknown as EnCatalogParts;

export type EnCatalog = EnCatalogParts;
