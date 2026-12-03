import { defineConfig } from "astro/config";

// Static output for Cloudflare Pages. No inline script or style is
// emitted, so public/_headers can carry a strict Content-Security-Policy.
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
  vite: { build: { assetsInlineLimit: 0 } },
});
