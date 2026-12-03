# MubinFlow public website

Static site for `mubinflow.com` (Astro, hand-written CSS). It lives apart
from the product: its own pnpm workspace and lockfile, nothing imported
from `packages/` at build time.

Read `docs/spec.md` and `docs/design-direction.md` first.

## Run

```bash
cd site
pnpm install
pnpm dev          # local preview with reload
pnpm check        # typecheck, lint, unit tests, build, browser checks
pnpm review       # after a build: captures into docs/review/
```

The browser checks use Playwright 1.63 with the Chromium already on the
machine (`/opt/pw-browsers/chromium` in cloud sessions).

## The sample data

`src/data/sample.json` is generated from the product code. Regenerate it
from the repository root after `pnpm install` there:

```bash
npx tsx site/scripts/generate-sample.ts
```

Never edit the JSON by hand. The unit tests fail if the working shown on
the page stops matching the engine's result.

## Deploy (Cloudflare Pages, done by the lead)

- Root directory `site`, build command `pnpm build`, output `dist`.
- Set `ASTRO_TELEMETRY_DISABLED=1` in the build environment.
- `dist/_headers` is written at build time by `astro.config.mjs` and
  carries `noindex` (until launch) and the Content-Security-Policy.
- The contact endpoint ("Book a demo") is `functions/api/contact.ts`. It
  hands each message to the `mubinflow-contact` Worker. Until the steps in
  "Contact form delivery" below are done, the visitor sees "Could not send
  your request" and nothing is delivered.
- Spam guards: the honeypot field and a per-IP rate limit in the sender.
- At launch: set `"launched": true` in `launch.json` and rebuild. That
  one switch removes the `noindex` meta from every page, drops the
  `X-Robots-Tag` line from the generated `dist/_headers`, and adds the
  sitemap line to `robots.txt`. Nothing else needs editing.
- `public/og.png` is the share image; `node scripts/make-og.mjs`
  rebuilds it from the brand wordmark.

## Contact form delivery

The form posts to `functions/api/contact.ts`, a Cloudflare Pages Function.
Pages Functions cannot declare a `send_email` binding, so a separate Worker,
`workers/contact-sender`, owns that binding. The Function reaches it through
the `CONTACT_SENDER` service binding. The sender sends one e-mail:

- from `demo@mubinflow.com` ("MubinFlow website") to the secret `CONTACT_TO`;
- `replyTo` the visitor's address; subject "Demo request: <name>", with line
  breaks and control characters removed and the length capped;
- plain text and HTML bodies, every visitor value HTML-escaped; the page
  language and a UTC timestamp.

Answers from the Function: 200 `{ok:true}`; 422 invalid fields; 400
`bad-request`; 413 `too-large` (over 16 KiB); 415 `unsupported-media-type`;
405 for any method but POST; 429 `rate-limited` (more than 5 requests in
60 seconds from one IP); 503 `not-configured` (no `CONTACT_SENDER` binding,
or no valid `CONTACT_TO` on the sender); 502 `send-failed`.
The sender validates again and logs only Cloudflare's error code, never the
message text or the recipient.

The page language comes from the Referer path (`/ar` is Arabic, anything
else English); with no Referer it is `unknown`.

Send only to the owner's inbox. The binding has no recipient restriction in
its configuration, and once the sending domain is onboarded it can send to
any address. So `to` is set from `CONTACT_TO` only; the unit tests check that the
visitor's address appears only as `replyTo`. Do not rely on the plan to stop
it.

### Build

```bash
pnpm build:functions   # artefacts/functions/: Functions artefacts (see below)
pnpm build:sender      # workers/contact-sender/dist/index.js (dry run, no upload)
```

`build:functions` runs `wrangler pages functions build` (Wrangler 4.165.0,
pinned) with `--minify`, `--outfile` for the bundle and `--output-config-path` for the
routing file, then writes `_routes.json` itself with `/api/*`. Wrangler
resolves `--outdir` relative to the config file, which is why the sender
writes into its own folder. Verified in the installed Wrangler source and
by running both builds; nothing is deployed.

### Set-up for the lead (not done by the code)

1. Sender Worker `mubinflow-contact`: upload `workers/contact-sender/dist/
   index.js` as module `index.js` with `compatibility_date` 2026-10-15 and
   bindings `{"type":"send_email","name":"EMAIL"}` and
   `{"type":"secret_text","name":"CONTACT_TO","text":"<owner inbox>"}`.
   Keep the workers.dev subdomain off. Not verified: the exact API call for
   the subdomain setting.
2. Pages project: add the service binding in Settings, Bindings, Add,
   Service binding, variable name `CONTACT_SENDER`, service
   `mubinflow-contact`. Redeploy afterwards; the Pages docs say the binding
   takes effect only after a redeploy. Not verified: the exact
   `deployment_configs` JSON for a Direct Upload project.
3. Pages deployment, "create deployment" multipart form (field names
   verified in Wrangler 4.165.0's deploy code):

   | Field | File |
   | --- | --- |
   | `manifest` | JSON map of static paths to hashes (the static upload) |
   | `_worker.bundle` | `artefacts/functions/_worker.bundle` (multipart Worker body) |
   | `_routes.json` | `artefacts/functions/_routes.json` |
   | `functions-filepath-routing-config.json` | `artefacts/functions/functions-filepath-routing-config.json` |
   | `_headers`, `_redirects` | the site build output, as before |

### Rate limit

The sender enforces 5 demo requests per 60 seconds per visitor IP, with the
Workers Rate Limiting binding `RATE_LIMIT`. The Function passes the IP from
`CF-Connecting-IP` in the `x-visitor-ip` header; with no IP, all such
requests share one key. The IP is never logged and never put in the e-mail.
Counts are approximate and per Cloudflare location. Only 10 or 60 second
windows exist, so the limit is 5 per 60 seconds.

If the binding is absent, delivery still works and each request logs
`contact.rate-limit-unbound` (no IP). Binding block for the API upload
(`namespace_id` must be unused on the account; `wrangler.jsonc` has 1001):

```json
{"type":"ratelimit","name":"RATE_LIMIT","namespace_id":"1001",
 "simple":{"limit":5,"period":60}}
```

Not verified: whether this account's plan accepts the binding. The deploy
decides it; if refused, remove the block and the limit is off.

## Tooling note

The site pins TypeScript 6.0.3, not the repo's 7.0.2: `astro check` and
`typescript-eslint` do not support TypeScript 7 yet.

## Real product screens

`public/product/` holds real screens of the product, captured from the
repository's own web demo with its fictional sample data. To refresh
them, from the repository root:

    pnpm --filter @payroll/web build
    (cd apps/web && npx vite preview --port 4173 --strictPort)
    (cd site && node scripts/capture-product.mjs)

The script writes AVIF (1280 and 2000 wide) and WebP (1280) per screen
and language, and `src/data/screens.json`. Which modules get a screen,
and why the others do not, is in `docs/MODULES.md`.
