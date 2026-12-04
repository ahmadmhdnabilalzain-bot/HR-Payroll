import { renameSync, rmSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { defineConfig } from "astro/config";

const read = (file) =>
  JSON.parse(readFileSync(new URL(file, import.meta.url), "utf8"));
const launch = read("./launch.json");
// The site's main address, written once in origin.json.
const { origin } = read("./origin.json");

// Cloudflare Pages reads dist/_headers. It is written at build time so
// that the noindex header follows the one switch in launch.json.
const headers = {
  name: "mubinflow-headers",
  hooks: {
    "astro:build:done": ({ dir }) => {
      const all = [
        launch.launched ? null : "  X-Robots-Tag: noindex, nofollow",
        "  Content-Security-Policy: default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; font-src 'self'; connect-src 'self'; manifest-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
        "  X-Content-Type-Options: nosniff",
        "  Referrer-Policy: strict-origin-when-cross-origin",
        "  Permissions-Policy: camera=(), microphone=(), geolocation=(), interest-cohort=()",
        "  X-Frame-Options: DENY",
        "  Strict-Transport-Security: max-age=31536000",
        "  Cross-Origin-Opener-Policy: same-origin",
        "  Cross-Origin-Resource-Policy: same-origin",
        "  Cross-Origin-Embedder-Policy: require-corp",
        // Pages adds "Access-Control-Allow-Origin: *" by default; nothing here is for other sites.
        "  ! Access-Control-Allow-Origin",
      ].filter(Boolean);
      const text = [
        "/*",
        ...all,
        "",
        "/assets/*",
        "  Cache-Control: public, max-age=31536000, immutable",
        "",
      ].join("\n");
      writeFileSync(fileURLToPath(new URL("_headers", dir)), text);
      // Cloudflare Pages serves the nearest 404.html with HTTP 404. Astro
      // writes only the root one in that form, so the Arabic page is
      // moved from ar/404/index.html to ar/404.html.
      const nested = fileURLToPath(new URL("ar/404/", dir));
      renameSync(`${nested}index.html`, fileURLToPath(new URL("ar/404.html", dir)));
      rmSync(nested, { recursive: true });
    },
  },
};

// Static output for Cloudflare Pages. No inline script or style is
// emitted, so the Content-Security-Policy above can be strict.
export default defineConfig({
  site: origin,
  output: "static",
  trailingSlash: "always",
  build: { inlineStylesheets: "never", assets: "assets" },
  i18n: {
    locales: ["en", "ar"],
    defaultLocale: "en",
    routing: { prefixDefaultLocale: false },
  },
  devToolbar: { enabled: false },
  integrations: [headers],
  vite: { build: { assetsInlineLimit: 0 } },
});
