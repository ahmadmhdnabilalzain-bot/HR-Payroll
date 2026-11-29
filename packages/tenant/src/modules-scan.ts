import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";

/**
 * Module ids are read from the `module.ts` files of the web app, the
 * one place that declares them. Node only: not exported by the package
 * index, so the web bundle never sees it.
 */
const WEB = join("apps", "web", "src");

function moduleFiles(dir: string): string[] {
  const out: string[] = [];
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) {
      if (e.name !== "node_modules") out.push(...moduleFiles(p));
    } else if (e.name === "module.ts") out.push(p);
  }
  return out;
}

const ID = /defineModule\(\{\s*id:\s*(?:"([a-z0-9-]+)"|([A-Za-z_]\w*))/;

/** A module may name its id with a constant declared beside it. */
function constantIn(dir: string, name: string): string | null {
  const re = new RegExp(`const ${name}\\s*=\\s*"([a-z0-9-]+)"`);
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (!e.isFile() || !/\.tsx?$/.test(e.name)) continue;
    const m = re.exec(readFileSync(join(dir, e.name), "utf8"));
    if (m?.[1] !== undefined) return m[1];
  }
  return null;
}

/** The `id` of each module file; null when the folder is not there. */
export function moduleIdsIn(root: string): string[] | null {
  const dir = join(root, WEB);
  if (!existsSync(dir)) return null;
  const ids: string[] = [];
  for (const f of moduleFiles(dir)) {
    const m = ID.exec(readFileSync(f, "utf8"));
    const id = m?.[1] ?? (m?.[2] === undefined ? null
      : constantIn(dirname(f), m[2]));
    if (id !== null) ids.push(id);
  }
  return ids.sort();
}
