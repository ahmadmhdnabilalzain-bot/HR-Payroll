import type { APIRoute } from "astro";
import { LAUNCHED, ORIGIN } from "../lib/site";

// Before launch crawlers may fetch the pages, so that they see each
// page's noindex. After launch the sitemap is announced as well.
export const GET: APIRoute = () => {
  const lines = ["User-agent: *", "Allow: /"];
  if (LAUNCHED) lines.push("", `Sitemap: ${ORIGIN}/sitemap.xml`);
  return new Response(lines.join("\n") + "\n", {
    headers: { "content-type": "text/plain; charset=utf-8" },
  });
};
