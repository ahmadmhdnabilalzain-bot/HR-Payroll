import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

/**
 * The engine and wps packages are pure, but their modules freeze
 * constants at top level, which the bundler reads as side effects.
 * Declaring them side-effect free lets an unused rule pack (and the
 * whole gratuity code) stay out of chunks that do not import it.
 */
const PURE_PACKAGES = /[\\/]packages[\\/](engine|wps|contract)[\\/]/;
const REACT_PACKAGES =
  /[\\/]node_modules[\\/](react|react-dom|scheduler)[\\/]/;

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

export default defineConfig({
  plugins: [fromWeb, react()],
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
      output: {
        /* React changes rarely: its own hashed file, so a redeploy of
         * the app code does not make the browser fetch it again. */
        manualChunks: (id: string) =>
          REACT_PACKAGES.test(id) ? "react-vendor" : undefined,
      },
    },
  },
});
