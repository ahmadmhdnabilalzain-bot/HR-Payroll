// Minimal static server for dist/, used by the browser checks and captures.
// Usage: node scripts/serve-dist.mjs [port]
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../dist/", import.meta.url));
const port = Number(process.argv[2] ?? 4398);
// The same headers the host will send for every path (the "/*" block of
// dist/_headers), so the browser checks run under them.
const siteHeaders = {};
try {
  const text = await readFile(join(root, "_headers"), "utf8");
  const block = text.split(/\n\s*\n/)[0] ?? "";
  for (const line of block.split("\n").slice(1)) {
    const at = line.indexOf(":");
    if (at > 0) siteHeaders[line.slice(0, at).trim().toLowerCase()] = line.slice(at + 1).trim();
  }
} catch {
  // No build yet: the first request will 404 anyway.
}
const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".webmanifest": "application/manifest+json",
  ".png": "image/png",
  ".avif": "image/avif",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
};

createServer(async (req, res) => {
  // On Windows normalize() returns backslashes; the 404 lookup below walks
  // up the URL by "/", so keep the path in URL form.
  const path = normalize(decodeURIComponent(new URL(req.url, "http://x").pathname)).replaceAll("\\", "/");
  let file = join(root, path);
  if (!file.startsWith(root)) {
    res.writeHead(403).end();
    return;
  }
  try {
    if ((await stat(file)).isDirectory()) file = join(file, "index.html");
    const body = await readFile(file);
    const head = { ...siteHeaders, "content-type": types[extname(file)] ?? "application/octet-stream" };
    res.writeHead(200, head);
    res.end(body);
  } catch {
    // As Cloudflare Pages does: the nearest 404.html up the tree, with 404.
    let dir = path.endsWith("/") ? path : path.slice(0, path.lastIndexOf("/") + 1);
    for (;;) {
      try {
        const body = await readFile(join(root, dir, "404.html"));
        res.writeHead(404, { ...siteHeaders, "content-type": types[".html"] }).end(body);
        return;
      } catch {
        if (dir === "/" || dir === "") break;
        dir = dir.slice(0, dir.slice(0, -1).lastIndexOf("/") + 1);
      }
    }
    res.writeHead(404, { "content-type": "text/plain" }).end("Not found");
  }
}).listen(port, "127.0.0.1", () => {
  console.log(`dist served at http://127.0.0.1:${port}`);
});
