import type { APIRoute } from "astro";
import { ORIGIN, PATHS } from "../lib/site";

// Every page with its English and Arabic alternates. It is not announced
// in robots.txt until launch.
export const GET: APIRoute = () => {
  const urls = Object.values(PATHS).flatMap((pair) =>
    (["en", "ar"] as const).map(
      (lang) => `  <url>
    <loc>${ORIGIN}${pair[lang]}</loc>
    <xhtml:link rel="alternate" hreflang="en" href="${ORIGIN}${pair.en}"/>
    <xhtml:link rel="alternate" hreflang="ar" href="${ORIGIN}${pair.ar}"/>
    <xhtml:link rel="alternate" hreflang="x-default" href="${ORIGIN}${pair.en}"/>
  </url>`,
    ),
  );
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls.join("\n")}
</urlset>
`;
  return new Response(xml, { headers: { "content-type": "application/xml; charset=utf-8" } });
};
