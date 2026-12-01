import { fileURLToPath, pathToFileURL } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

/**
 * The engine and wps packages are pure, but their modules freeze
 * constants at top level, which the bundler reads as side effects.
 * Declaring them side-effect free lets an unused rule pack (and the
 * whole gratuity code) stay out of chunks that do not import it.
 */
const PURE_PACKAGES = /[\\/]packages[\\/](engine|wps|contract)[\\/]/;

/**
 * src/payrun/serverResult.ts reads the server's pay-run maths straight
 * from packages/api. That file imports @payroll packages, but a lean
 * install (pnpm --filter "@payroll/web...") puts them in the web app's
 * node_modules only, so they are resolved from here.
 */
const fromWeb = {
  name: "payroll-from-web",
  enforce: "pre" as const,
  async resolveId(
    this: { resolve: (...a: unknown[]) => Promise<unknown> },
    id: string, importer: string | undefined, opts: object) {
    if (!id.startsWith("@payroll/") || !importer) return null;
    if (!/[\\/]packages[\\/]api[\\/]/.test(importer)) return null;
    return this.resolve(id, fileURLToPath(
      new URL("./src/main.tsx", import.meta.url)),
    { ...opts, skipSelf: true });
  },
};

/**
 * Writes dist/build-stamp.json at every build: the commit and checkout
 * the build came from (scripts/build-stamp.mjs), so the e2e runner can
 * tell which build a preview server serves. It never fails the build:
 * without git the stamp says commit "unknown".
 */
const STAMP_MODULE = fileURLToPath(new URL(
  "./scripts/build-stamp.mjs", import.meta.url));
const buildStamp = {
  name: "payroll-build-stamp",
  apply: "build" as const,
  async generateBundle(this: {
    emitFile: (f: { type: "asset"; fileName: string; source: string }) =>
      void;
    warn: (message: string) => void;
  }) {
    /* Only the e2e runner asks for it (E2E_BUILD_STAMP=1): a public
     * build (Render) must not publish a stamp of this checkout. */
    if (process.env["E2E_BUILD_STAMP"] !== "1") return;
    try {
      /* A file URL from a variable, not an import: the .mjs is not
       * typed for tsc (no allowJs), and this runs in Node only. */
      const stamp = await import(pathToFileURL(STAMP_MODULE).href);
      this.emitFile({ type: "asset", fileName: stamp.STAMP_FILE,
        source: `${JSON.stringify(stamp.currentStamp(), null, 2)}\n` });
    } catch (e) {
      this.warn(`build stamp not written: ${String(e)}`);
    }
  },
};

export default defineConfig({
  plugins: [fromWeb, buildStamp, react()],
  resolve: {
    /* The Arabic PDF fonts (src/pdf/engine/arabic/fontData.ts). */
    alias: [
      { find: "plex-files", replacement: fileURLToPath(new URL(
        "./node_modules/@fontsource/ibm-plex-sans-arabic/files",
        import.meta.url)) },
      /* zod without its eval probe, for the strict CSP (zodJitless.ts). */
      { find: /^zod$/, replacement: fileURLToPath(new URL(
        "./src/zodJitless.ts", import.meta.url)) },
    ],
  },
  /* Names this build, so a story kept in a tab by an older build is
   * dropped, not read by new code (src/demo/persist.ts). */
  define: { __BUILD_ID__: JSON.stringify(Date.now().toString(36)) },
  server: { port: 5173 },
  preview: { port: 4173 },
  build: {
    /* The owner's iPhone may run anything from iOS 15.4 up: syntax
     * and CSS are lowered for Safari 15 (es2022 shipped class static
     * blocks, which Safari reads only from 16.4), and for the
     * Chromium browsers a Windows laptop runs. */
    target: ["es2020", "safari15", "chrome100", "edge100", "firefox100"],
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      treeshake: {
        moduleSideEffects: (id: string) => !PURE_PACKAGES.test(id),
      },
    },
  },
});
