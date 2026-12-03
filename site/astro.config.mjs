import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { defineConfig } from "astro/config";

const launch = JSON.parse(
  readFileSync(new URL("./launch.json", import.meta.url), "utf8"),
);

// Cloudflare Pages reads dist/_headers. It is written at build time so
// that the noindex header follows the one switch in launch.json.
const headers = {
  name: "mubinflow-headers",
  hooks: {
    "astro:build:done": ({ dir }) => {
      const all = [
        launch.launched ? null : "  X-Robots-Tag: noindex, nofollow",
        "  Content-Security-Policy: default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; font-src 'self'; connect-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
        "  X-Content-Type-Options: nosniff",
        "  Referrer-Policy: strict-origin-when-cross-origin",
        "  Permissions-Policy: camera=(), microphone=(), geolocation=(), interest-cohort=()",
        "  X-Frame-Options: DENY",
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
    },
  },
};

// Static output for Cloudflare Pages. No inline script or style is
// emitted, so the Content-Security-Policy above can be strict.
export default defineConfig({
  site: "https://mubinflow.com",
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
