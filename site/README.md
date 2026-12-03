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
- `public/_headers` carries `noindex` and the Content-Security-Policy.
- `functions/api/contact.ts` is the contact endpoint. It answers 503
  until a mail provider is wired inside `deliver` and `CONTACT_TO` is set
  in the Pages project. The receiving address must stay out of git.
- At launch: remove the `robots` meta in `src/layouts/Base.astro` and
  the `X-Robots-Tag` line in `public/_headers`.

## Tooling note

The site pins TypeScript 6.0.3, not the repo's 7.0.2: `astro check` and
`typescript-eslint` do not support TypeScript 7 yet.
