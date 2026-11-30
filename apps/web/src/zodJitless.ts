import { config } from "zod/v4/core";

/**
 * Stands in for `zod` in the built site (vite.config.ts alias).
 *
 * The site is served with a Content-Security-Policy that has no
 * 'unsafe-eval'. Zod checks whether it may compile a faster parser by
 * trying `new Function("")`; the try is caught, but the browser still
 * reports a policy violation. Switching the compiled parsers off skips
 * the try: the same results, slightly slower parsing, nothing on a hot
 * path. The setting is made here, in the module every `import "zod"`
 * now reaches first, so it is in place before any schema is built.
 */
config({ jitless: true });

export * from "zod/v4";
export { default, z } from "zod/v4";
