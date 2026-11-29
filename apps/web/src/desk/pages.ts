import type { DeskPage } from "./define";

/**
 * Every desk idea's page, found by one glob over the idea folders. It
 * is written once and never edited when an idea is added. Vite
 * resolves the glob at build time; the page definitions are tiny (the
 * screens behind them are lazy), so loading them all is cheap.
 */
const FILES = import.meta.glob<{ default?: DeskPage }>("./*/page.ts",
  { eager: true });

let list: readonly DeskPage[] | null = null;

export function deskPages(): readonly DeskPage[] {
  if (list === null) {
    const out: DeskPage[] = [];
    for (const [file, m] of Object.entries(FILES)) {
      if (m.default === undefined) {
        throw new Error(`${file} has no default page definition`);
      }
      out.push(m.default);
    }
    const ids = new Set<string>();
    const paths = new Set<string>();
    for (const p of out) {
      if (ids.has(p.id)) throw new Error(`desk page "${p.id}" twice`);
      if (paths.has(p.path)) throw new Error(`desk path "${p.path}" twice`);
      ids.add(p.id);
      paths.add(p.path);
    }
    list = out.sort((a, b) => a.path.localeCompare(b.path));
  }
  return list;
}

export const pageByPath = (path: string): DeskPage | undefined =>
  deskPages().find((p) => p.path === path);

export const pageById = (id: string): DeskPage | undefined =>
  deskPages().find((p) => p.id === id);
