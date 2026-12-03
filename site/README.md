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
- `functions/api/contact.ts` is the contact endpoint ("Book a demo").
  It is NOT wired to a mail provider. Today a submission fails: with the
  function deployed it answers 503; on a static deploy without it the
  host answers 404 or 405. Either way the visitor sees "Could not send
  your request. Please try again in a few minutes." and nothing is
  delivered. To connect it:
  1. Choose a provider and write its call inside `deliver`. Two options
     that need no server of ours: Cloudflare Email Routing's send
     binding (the destination must be a verified address on the
     account), or a transactional mail API such as Resend over HTTPS.
  2. Set these in the Pages project (Settings, Variables and Secrets,
     encrypted), never in the repository or in client code:
     `CONTACT_TO` (the receiving address), `CONTACT_FROM` (a sender on a
     verified domain) and, for an API provider, its key.
  3. Deploy with `site` as the root directory so Pages picks up
     `functions/`. Add rate limiting or Turnstile before launch; the
     honeypot field is the only spam guard today.
- At launch: set `"launched": true` in `launch.json` and rebuild. That
  one switch removes the `noindex` meta from every page, drops the
  `X-Robots-Tag` line from the generated `dist/_headers`, and adds the
  sitemap line to `robots.txt`. Nothing else needs editing.
- `public/og.png` is the share image; `node scripts/make-og.mjs`
  rebuilds it from the brand wordmark.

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
