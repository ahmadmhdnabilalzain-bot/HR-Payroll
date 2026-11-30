/**
 * Assembles a catalogue from the files the index globbed. The
 * namespace is the file name and the file's export of that name.
 * A file whose name has a hyphen is a helper, not a namespace, and
 * is never globbed. A clash throws, naming both files.
 */
export function collectCatalogue(
  modules: Record<string, Record<string, unknown>>,
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  const from: Record<string, string> = {};
  for (const path of Object.keys(modules).sort()) {
    const file = path.replace(/^.*\//, "");
    const ns = file.replace(/\.ts$/, "");
    const mod = modules[path] as Record<string, unknown>;
    const names = Object.keys(mod);
    if (names.length !== 1 || names[0] !== ns) {
      throw new Error(`${file} must export exactly "${ns}", got ` +
        `[${names.join(", ")}]`);
    }
    const prior = from[ns];
    if (prior !== undefined) {
      throw new Error(`Catalogue namespace "${ns}" is in both ${prior} ` +
        `and ${file}`);
    }
    from[ns] = file;
    out[ns] = mod[ns];
  }
  return out;
}
